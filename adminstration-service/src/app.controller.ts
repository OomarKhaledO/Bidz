import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
  // Open page to check that the service is running.
  @Get()
  getStatus() {
    return { service: 'administration', status: 'ok' };
  }
}
