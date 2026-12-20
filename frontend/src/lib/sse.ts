// Server-Sent Events send text blocks like this, and an empty line ends each block:
//
//   id: 7
//   event: request
//   data: {"path":"/admin/stats"}
//
// This reads one block (without the empty line at the end).

export type SseMessage = {
  event: string;
  data: string;
};

export function parseEventBlock(block: string): SseMessage {
  let event = "message";
  const dataLines: string[] = [];

  const lines = block.split("\n");
  for (const line of lines) {
    if (line.startsWith("event:")) {
      event = line.slice(6).trim();
    } else if (line.startsWith("data:")) {
      dataLines.push(line.slice(5).trim());
    }
  }

  return { event: event, data: dataLines.join("\n") };
}
