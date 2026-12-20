import { Injectable, MessageEvent } from '@nestjs/common';
import { interval, map, merge, Observable, Subject } from 'rxjs';
import { TrafficEvent } from './traffic.types';

// How many recent requests are kept in memory.
const MAX_EVENTS = 50;

// How often an empty "ping" is sent, so proxies do not close a quiet stream (in milliseconds).
const PING_EVERY = 20000;

@Injectable()
export class TrafficService {
  private recent: TrafficEvent[] = [];
  private nextId = 1;
  private live = new Subject<TrafficEvent>();

  // Called by the interceptor for every request.
  record(
    method: string,
    path: string,
    status: number,
    milliseconds: number,
    user: string | null,
    service?: string,
    reason?: string,
  ): void {
    const event: TrafficEvent = {
      id: this.nextId,
      time: new Date().toISOString(),
      method: method,
      path: path,
      status: status,
      milliseconds: milliseconds,
      user: user,
      service: service,
      reason: reason,
    };
    this.nextId = this.nextId + 1;

    this.recent.push(event);
    if (this.recent.length > MAX_EVENTS) {
      this.recent.shift();
    }

    // Everyone who has a stream open gets the event now.
    this.live.next(event);
  }

  // The last requests, oldest first.
  getRecent(): TrafficEvent[] {
    return this.recent;
  }

  // The stream for one admin: first the recent requests, then every new one.
  getStream(): Observable<MessageEvent> {
    const events = new Observable<TrafficEvent>((subscriber) => {
      // Step 1: send what already happened, so the page is not empty.
      for (const event of this.recent) {
        subscriber.next(event);
      }
      // Step 2: send each new request as it happens.
      const subscription = this.live.subscribe((event) => subscriber.next(event));
      return () => subscription.unsubscribe();
    });

    const requests = events.pipe(
      map((event): MessageEvent => ({ type: 'request', id: String(event.id), data: event })),
    );

    const pings = interval(PING_EVERY).pipe(
      map((): MessageEvent => ({ type: 'ping', data: 'ping' })),
    );

    return merge(requests, pings);
  }
}
