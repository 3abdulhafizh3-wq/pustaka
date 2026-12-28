import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { AuthService, SafeUser } from './auth.service';
import { SESSION_COOKIE_NAME, verifySessionToken } from './token.util';

export interface AuthenticatedRequest extends Request {
  user?: SafeUser;
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const cookieToken = req.cookies?.[SESSION_COOKIE_NAME] as
      | string
      | undefined;
    const authHeader = req.headers.authorization;
    const bearerToken =
      typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
        ? authHeader.slice(7).trim()
        : undefined;

    const token = cookieToken || bearerToken;
    if (!token) {
      throw new UnauthorizedException('Silakan masuk terlebih dahulu.');
    }

    const payload = verifySessionToken(token);
    if (!payload) {
      throw new UnauthorizedException('Sesi berakhir. Silakan masuk kembali.');
    }

    const user = await this.authService.findById(payload.sub);
    if (!user) {
      throw new UnauthorizedException('Akun tidak ditemukan.');
    }

    req.user = user;
    return true;
  }
}
