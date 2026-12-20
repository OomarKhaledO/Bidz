"use client";

import { useEffect, useState } from "react";
import { MOCKS, URLS } from "@/config";
import { ApiError, getToken } from "@/lib/http";
import { parseEventBlock } from "@/lib/sse";
import type { TrafficEvent } from "@/types";

// How many requests stay on the screen.
const MAX_SHOWN = 50;

// How long to wait before connecting again after the connection was lost (milliseconds).
const RETRY_AFTER = 3000;

type ConnectionState = "connecting" | "live" | "error";

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

// The colour of a status number: green is good, yellow is a client error, red is a server error.
function statusColor(status: number): string {
  if (status >= 500) {
    return "text-clay";
  }
  if (status >= 400) {
    return "text-amber";
  }
  return "text-emerald";
}

// Live traffic: the critical requests of the whole system (errors, refused access, sign-ins, credits,
// offers, deals, reports, admin actions), shown as they happen. The API gateway reports them.
// It uses SSE (Server-Sent Events). The browser's EventSource cannot send the Authorization
// header, so this reads the stream with fetch, and the token stays in the header.
export default function TrafficPanel() {
  const [events, setEvents] = useState<TrafficEvent[]>([]);
  const [connection, setConnection] = useState<ConnectionState>("connecting");
  const [problem, setProblem] = useState("");

  useEffect(() => {
    // There is no stream in mock mode.
    if (MOCKS.admin) {
      return;
    }

    const controller = new AbortController();

    // One block of text from the stream. Only the "request" events are shown.
    function handleBlock(block: string) {
      const message = parseEventBlock(block);
      if (message.event !== "request") {
        return;
      }
      const event = JSON.parse(message.data) as TrafficEvent;
      // The newest request goes on top.
      setEvents((before) => [event, ...before].slice(0, MAX_SHOWN));
    }

    // Opens the stream and reads it until the connection ends.
    async function connectOnce() {
      const token = getToken();
      if (!token) {
        throw new ApiError("You are not signed in to the Administration service.", 401);
      }

      const response = await fetch(URLS.admin + "/admin/traffic/stream", {
        headers: { Authorization: "Bearer " + token, Accept: "text/event-stream" },
        signal: controller.signal,
      });

      if (response.status === 401) {
        throw new ApiError("Your session is not valid. Sign in again.", 401);
      }
      if (response.status === 403) {
        throw new ApiError("Only an admin can watch the traffic.", 403);
      }
      if (!response.ok || !response.body) {
        throw new ApiError("The Administration service answered with status " + response.status + ".", response.status);
      }

      // The service sends the last requests again on every new connection,
      // so we start with an empty list.
      setEvents([]);
      setProblem("");
      setConnection("live");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const part = await reader.read();
        if (part.done) {
          break;
        }
        buffer = buffer + decoder.decode(part.value, { stream: true });
        buffer = buffer.replace(/\r\n/g, "\n");

        // An empty line ends a block, so we cut the buffer at each empty line.
        let end = buffer.indexOf("\n\n");
        while (end !== -1) {
          const block = buffer.slice(0, end);
          buffer = buffer.slice(end + 2);
          handleBlock(block);
          end = buffer.indexOf("\n\n");
        }
      }

      throw new Error("The connection was closed. Trying again...");
    }

    // Connects, and connects again when the connection is lost.
    async function run() {
      while (!controller.signal.aborted) {
        try {
          await connectOnce();
        } catch (error) {
          // The page was left. This is not a problem.
          if (controller.signal.aborted) {
            return;
          }
          setConnection("error");
          if (error instanceof Error) {
            setProblem(error.message);
          } else {
            setProblem("The live traffic stopped.");
          }
          // Trying again cannot fix a wrong token or a wrong role.
          if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
            return;
          }
        }
        await wait(RETRY_AFTER);
      }
    }

    run();

    // Leaving the page closes the connection.
    return () => controller.abort();
  }, []);

  if (MOCKS.admin) {
    return (
      <div className="border border-line bg-paper p-5 text-sm text-muted">
        Live traffic needs the real Administration service. Set NEXT_PUBLIC_MOCK_ADMIN=false in
        .env.local and restart the frontend.
      </div>
    );
  }

  let light = "bg-amber";
  let words = "Connecting...";
  if (connection === "live") {
    light = "bg-emerald";
    words = "Live";
  } else if (connection === "error") {
    light = "bg-clay";
    words = "Not connected";
  }

  let problemBox = null;
  if (problem !== "") {
    problemBox = <p className="text-sm text-clay">{problem}</p>;
  }

  const rows = [];
  for (const event of events) {
    let userText = "-";
    if (event.user !== null) {
      userText = event.user;
    }
    rows.push(
      <tr key={event.id} className="border-t border-line">
        <td className="py-1.5 pr-4 tabular-nums text-muted">{new Date(event.time).toLocaleTimeString()}</td>
        <td className="py-1.5 pr-4 font-medium">{event.method}</td>
        <td className="py-1.5 pr-4 font-mono text-xs break-all">{event.path}</td>
        <td className="py-1.5 pr-4 text-muted">{event.service || "-"}</td>
        <td className="py-1.5 pr-4">{event.reason || "-"}</td>
        <td className={"py-1.5 pr-4 tabular-nums " + statusColor(event.status)}>{event.status}</td>
        <td className="py-1.5 pr-4 tabular-nums text-muted">{event.milliseconds} ms</td>
        <td className="py-1.5 text-muted">{userText}</td>
      </tr>
    );
  }

  let table = <p className="text-sm text-muted">No critical requests yet. Sign in, place an offer or trigger an error and it appears here.</p>;
  if (rows.length > 0) {
    table = (
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="text-[11px] uppercase tracking-[0.12em] text-muted">
              <th className="pb-2 pr-4 font-normal">Time</th>
              <th className="pb-2 pr-4 font-normal">Method</th>
              <th className="pb-2 pr-4 font-normal">Path</th>
              <th className="pb-2 pr-4 font-normal">Service</th>
              <th className="pb-2 pr-4 font-normal">Why</th>
              <th className="pb-2 pr-4 font-normal">Status</th>
              <th className="pb-2 pr-4 font-normal">Duration</th>
              <th className="pb-2 font-normal">User</th>
            </tr>
          </thead>
          <tbody>{rows}</tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-sm">
        <span className={"inline-block w-2.5 h-2.5 " + light} />
        <span>{words}</span>
        <span className="text-muted">· showing the last {MAX_SHOWN} requests, newest first</span>
      </div>
      {problemBox}
      {table}
    </div>
  );
}
