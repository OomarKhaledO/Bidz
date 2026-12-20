// One request that reached the service. The admin sees these live.
export type TrafficEvent = {
  id: number;
  time: string;
  method: string;
  path: string;
  status: number;
  milliseconds: number;
  user: string | null;
};
