import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { hashPassword } from './password.util';
import { createDeviceToken } from './token.util';

export interface SafeUser {
  id: number;
  nama: string;
  email: string;
  createdAt: Date;
}

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  async createDeviceUser(): Promise<{ user: SafeUser; token: string }> {
    const deviceId = randomUUID();
    const user = await this.prisma.user.create({
      data: {
        nama: 'Koleksi Perangkat',
        email: `device-${deviceId}@local.pustaka`,
        passwordHash: hashPassword(randomUUID()),
      },
      select: {
        id: true,
        nama: true,
        email: true,
        createdAt: true,
      },
    });

    const token = createDeviceToken(user.id, user.email);
    return { user, token };
  }

  async findById(id: number): Promise<SafeUser | null> {
    return this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        nama: true,
        email: true,
        createdAt: true,
      },
    });
  }
}
