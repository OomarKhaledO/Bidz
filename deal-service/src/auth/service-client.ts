import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

export type ServiceResult = { status: number; data: any };

// Calls another service over HTTP. Without a token it signs a short "service" token
// with the shared JWT secret, so only our own services can use the internal calls.
@Injectable()
export class ServiceClient {
  constructor(private readonly jwtService: JwtService) {}

  async call(name: string, baseUrl: string, path: string, method = 'GET', body?: object, token?: string): Promise<ServiceResult> {
    const bearer = token ?? (await this.jwtService.signAsync({ sub: 'service', role: 'service' }, { expiresIn: '1m' }));
    const headers: Record<string, string> = { Authorization: 'Bearer ' + bearer };
    if (body) headers['Content-Type'] = 'application/json';

    let response: Response;
    try {
      response = await fetch(baseUrl + path, { method, headers, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(8000) });
    } catch (error) {
      throw new ServiceUnavailableException('The ' + name + ' service is not reachable right now.');
    }

    let data: any = null;
    const text = await response.text();
    if (text) {
      try {
        data = JSON.parse(text);
      } catch (error) {
        data = null;
      }
    }
    return { status: response.status, data };
  }
}
