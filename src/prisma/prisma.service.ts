import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);

  onModuleInit() {
    if (!process.env.DATABASE_URL) {
      this.logger.error(
        'DATABASE_URL belum diatur. Tambahkan environment variable DATABASE_URL (PostgreSQL).',
      );
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
