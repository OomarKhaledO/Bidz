// One request that reached the service. The admin sees these live.
export type TrafficEvent = {
  id: number;
  time: string;
  method: string;
  path: string;
  status: number;
  milliseconds: number;
  user: string | null;
  // Which service handled it, and why it is worth the admin's attention (set by the gateway).
  service?: string;
  reason?: string;
};
