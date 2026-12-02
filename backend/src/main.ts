// ใช้เวลาประเทศไทยในการคำนวณ "กี่วันที่แล้ว"
process.env.TZ = process.env.TZ || 'Asia/Bangkok';

import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors({ origin: process.env.CORS_ORIGIN?.split(',') ?? true });
  app.setGlobalPrefix('api');
  const port = Number(process.env.PORT ?? 3001);
  await app.listen(port);
  console.log(`CRM API พร้อมใช้งานที่ http://localhost:${port}/api`);
}
await bootstrap();
