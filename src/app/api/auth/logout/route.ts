import { NextResponse } from 'next/server';
import { COOKIE_OPTIONS } from '@/lib/auth';

export async function POST() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set({ ...COOKIE_OPTIONS, value: '', maxAge: 0 });
  return response;
}
