import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { hashPassword, verifyPassword } from './password.util';
import { createSessionToken } from './token.util';

export interface SafeUser {
  id: number;
  nama: string;
  email: string;
  createdAt: Date;
}

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  async register(dto: RegisterDto): Promise<{ user: SafeUser; token: string }> {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (existing) {
      throw new ConflictException('Email sudah terdaftar. Silakan masuk.');
    }

    const user = await this.prisma.user.create({
      data: {
        nama: dto.nama,
        email: dto.email,
        passwordHash: hashPassword(dto.password),
      },
      select: {
        id: true,
        nama: true,
        email: true,
        createdAt: true,
      },
    });

    const token = createSessionToken(user.id, user.email);
    return { user, token };
  }

  async login(dto: LoginDto): Promise<{ user: SafeUser; token: string }> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (!user || !verifyPassword(dto.password, user.passwordHash)) {
      throw new UnauthorizedException('Email atau password tidak sesuai.');
    }

    const safeUser: SafeUser = {
      id: user.id,
      nama: user.nama,
      email: user.email,
      createdAt: user.createdAt,
    };
    const token = createSessionToken(user.id, user.email);
    return { user: safeUser, token };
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
