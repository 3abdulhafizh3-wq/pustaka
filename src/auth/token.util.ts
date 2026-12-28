import { createHmac, timingSafeEqual } from 'node:crypto';

export interface SessionPayload {
  sub: number;
  email: string;
  exp: number;
}

export const SESSION_COOKIE_NAME = 'katalog_session';
export const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 hari

function getSecret(): string {
  return (
    process.env.SESSION_SECRET ||
    'katalog-buku-dev-fallback-secret-harap-set-env'
  );
}

export function createSessionToken(userId: number, email: string): string {
  const payload: SessionPayload = {
    sub: userId,
    email,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString(
    'base64url',
  );
  const sig = createHmac('sha256', getSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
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
    ) as SessionPayload;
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
