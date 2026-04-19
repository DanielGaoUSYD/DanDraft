import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
  @Get()
  root() {
    return {
      name: 'cas-backend',
      version: '0.0.0',
      docs: '/api/health',
    };
  }
}
