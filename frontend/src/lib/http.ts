import { URLS } from "@/config";
import type { ServiceName } from "@/config";

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number = 500) {
    super(message);
    this.status = status;
  }
}

// ---- JWT token (the Account service gives it to us when we sign in) ----

const TOKEN_KEY = "bidz_token";

export function getToken(): string | null {
  if (typeof window === "undefined") {
    return null;
  }
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

// ---- Small helpers ----

// MongoDB sends "_id". The UI always uses "id", so we rename it.
export function normalize(data: any): any {
  if (Array.isArray(data)) {
    const list = [];
    for (const item of data) {
      list.push(normalize(item));
    }
    return list;
  }

  if (data !== null && typeof data === "object") {
    const result: any = {};
    for (const key in data) {
      if (key === "_id") {
        result["id"] = normalize(data[key]);
      } else {
        result[key] = normalize(data[key]);
      }
    }
    return result;
  }

  return data;
}

// The services store money as whole cents. The UI shows dollars.
export function fromCents(cents: number): number {
  return cents / 100;
}

export function toCents(dollars: number): number {
  return Math.round(dollars * 100);
}

function buildQuery(query: Record<string, string | number | undefined>): string {
  const params = new URLSearchParams();

  for (const key in query) {
    const value = query[key];
    if (value === undefined || value === "" || value === "All") {
      continue;
    }
    params.set(key, String(value));
  }

  const text = params.toString();
  if (text === "") {
    return "";
  }
  return "?" + text;
}

// ---- The one function every real service call goes through ----

type RequestOptions = {
  method?: string;
  body?: unknown;
  query?: Record<string, string | number | undefined>;
};

export async function request<T>(service: ServiceName, path: string, options: RequestOptions = {}): Promise<T> {
  const method = options.method || "GET";
  const query = options.query || {};

  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const token = getToken();
  if (token) {
    headers["Authorization"] = "Bearer " + token;
  }

  const url = URLS[service] + path + buildQuery(query);

  let body: string | undefined = undefined;
  if (options.body) {
    body = JSON.stringify(options.body);
  }

  let response: Response;
  try {
    response = await fetch(url, { method: method, headers: headers, body: body });
  } catch (error) {
    throw new ApiError("Cannot reach the " + service + " service.", 0);
  }

  if (response.status === 204) {
    return null as T;
  }

  let data: any = null;
  try {
    data = await response.json();
  } catch (error) {
    data = null;
  }

  if (!response.ok) {
    let message = "The " + service + " service returned an error (" + response.status + ").";
    if (data && Array.isArray(data.message)) {
      message = data.message.join(", ");
    } else if (data && data.message) {
      message = data.message;
    }
    throw new ApiError(message, response.status);
  }

  return normalize(data) as T;
}
