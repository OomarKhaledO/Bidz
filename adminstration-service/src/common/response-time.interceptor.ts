import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable, tap } from 'rxjs';

// Adds the header X-Response-Time to every answer, for example: X-Response-Time: 12ms
// It measures how long the controller needed to answer. It works for good answers and for errors.
@Injectable()
export class ResponseTimeInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const response = context.switchToHttp().getResponse();
    const startTime = Date.now();

    return next.handle().pipe(
      tap({
        next: () => {
          this.addHeader(response, startTime);
        },
        error: () => {
          this.addHeader(response, startTime);
        },
      }),
    );
  }

  private addHeader(response: any, startTime: number) {
    // An SSE stream has already sent its headers, so there is nothing to add.
    if (response.headersSent) {
      return;
    }
    const milliseconds = Date.now() - startTime;
    response.setHeader('X-Response-Time', milliseconds + 'ms');
  }
}
