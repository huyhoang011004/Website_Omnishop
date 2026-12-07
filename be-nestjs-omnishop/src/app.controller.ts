import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
  @Get()
  getRoot(): { success: boolean; message: string } {
    return {
      success: true,
      message: 'Di Động Việt NestJS API đang hoạt động',
    };
  }

  @Get('health')
  getHealth(): { success: boolean; message: string; data: { status: string } } {
    return {
      success: true,
      message: 'OK',
      data: { status: 'healthy' },
    };
  }
}
