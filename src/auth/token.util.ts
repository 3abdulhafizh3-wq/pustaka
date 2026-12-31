import type { CookieOptions } from 'express';
import { createHmac, timingSafeEqual } from 'node:crypto';

export interface DevicePayload {
  sub: number;
  email: string;
  exp: number;
}

export const DEVICE_COOKIE_NAME = 'pustaka_device';
export const DEVICE_TTL_MS = 1000 * 60 * 60 * 24 * 365; // 1 tahun

function getSecret(): string {
  return (
    process.env.SESSION_SECRET ||
    'katalog-buku-dev-fallback-secret-harap-set-env'
  );
}

export function getDeviceCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: DEVICE_TTL_MS,
  };
}

export function createDeviceToken(userId: number, email: string): string {
  const payload: DevicePayload = {
    sub: userId,
    email,
    exp: Date.now() + DEVICE_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString(
    'base64url',
  );
  const sig = createHmac('sha256', getSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyDeviceToken(token: string): DevicePayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = createHmac('sha256', getSecret())
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8'),
    ) as DevicePayload;
    if (
      typeof payload.sub !== 'number' ||
      typeof payload.exp !== 'number' ||
      payload.exp < Date.now()
    ) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}
