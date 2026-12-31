import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthService, SafeUser } from './auth.service';
import {
  DEVICE_COOKIE_NAME,
  getDeviceCookieOptions,
  verifyDeviceToken,
} from './token.util';

export interface AuthenticatedRequest extends Request {
  user?: SafeUser;
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const http = context.switchToHttp();
    const req = http.getRequest<AuthenticatedRequest>();
    const res = http.getResponse<Response>();

    const cookieToken = req.cookies?.[DEVICE_COOKIE_NAME] as
      | string
      | undefined;

    if (cookieToken) {
      const payload = verifyDeviceToken(cookieToken);
      if (payload) {
        const existingUser = await this.authService.findById(payload.sub);
        if (existingUser) {
          req.user = existingUser;
          return true;
        }
      }
    }

    const { user, token } = await this.authService.createDeviceUser();
    res.cookie(DEVICE_COOKIE_NAME, token, getDeviceCookieOptions());
    req.user = user;
    return true;
  }
}
