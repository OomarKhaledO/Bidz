import { ServiceUnavailableException } from '@nestjs/common';

export type ServiceResult = {
  status: number;
  data: any;
};

// Calls another service over HTTP and gives back the status and the JSON body.
// The token of the person who made the request is passed on, so the other service knows who is asking.
export async function callService(
  serviceName: string,
  baseUrl: string,
  path: string,
  token: string,
  method: string = 'GET',
  body?: object,
): Promise<ServiceResult> {
  const headers: Record<string, string> = {
    Authorization: 'Bearer ' + token,
  };

  const options: RequestInit = { method: method, headers: headers };
  if (body) {
    headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }

  let response: Response;
  try {
    response = await fetch(baseUrl + path, options);
  } catch (error) {
    throw new ServiceUnavailableException(
      'The ' + serviceName + ' service is not reachable right now.',
    );
  }

  // Some answers have no body, so read it as text first.
  let data: any = null;
  const text = await response.text();
  if (text.length > 0) {
    try {
      data = JSON.parse(text);
    } catch (error) {
      data = null;
    }
  }

  return { status: response.status, data: data };
}

// MongoDB services may send "_id". We always want "id".
export function fixId(item: any): any {
  if (item && !item.id && item._id) {
    item.id = String(item._id);
  }
  return item;
}

// A list answer is either a plain array or { items: [...] }. This gives the array.
export function listFrom(data: any): any[] {
  if (Array.isArray(data)) {
    return data;
  }
  if (data && Array.isArray(data.items)) {
    return data.items;
  }
  return [];
}
