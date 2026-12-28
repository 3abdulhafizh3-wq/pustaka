import 'dotenv/config';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';
import cookieParser from 'cookie-parser';
import { join } from 'node:path';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  app.use(cookieParser());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const publicDir = join(process.cwd(), 'public');
  app.useStaticAssets(publicDir, { index: 'index.html' });

  app.use((req: Request, res: Response, next: NextFunction) => {
    if (
      req.method === 'GET' &&
      !req.path.startsWith('/api') &&
      !req.path.includes('.')
    ) {
      return res.sendFile(join(publicDir, 'index.html'));
    }
    return next();
  });

  const port = Number(process.env.PORT) || 3000;
  await app.listen(port);
  console.log(`Katalog Buku berjalan di http://localhost:${port}`);
}

bootstrap();
