import { SignJWT, jwtVerify } from 'jose';
import {active,binding,forget,opaque} from './browser-session';
import { cookies } from 'next/headers';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'idea-hunt-dev-secret-change-in-prod'
);

const COOKIE_NAME = 'ih_token';

export async function createToken(userId: number, username: string): Promise<string> {
  return new SignJWT({ userId, username })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('7d')
    .sign(JWT_SECRET);
}

export async function verifyToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return payload as unknown as { userId: number; username: string };
  } catch {
    return null;
  }
}

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  if (process.env.IDEA_HUNT_STAGING_ID === '1') {
    if (opaque(token)) {
      const current=await binding(token);
      if(!current)return null;
      if(await active(current.receipt))return {userId:current.userId,username:current.username};
      await forget(token);return null;
    }
    if(process.env.IDEAFLOW_REQUIRE_SESSION_STATUS==='1')return null;
  }
  return verifyToken(token);
}

export const COOKIE_OPTIONS = {
  name: COOKIE_NAME,
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  maxAge: 60 * 60 * 24 * 7,
  path: '/',
};
