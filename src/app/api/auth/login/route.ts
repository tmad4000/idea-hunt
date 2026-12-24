import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import getDb from '@/lib/db';
import { createToken, COOKIE_OPTIONS } from '@/lib/auth';

export async function POST(req: NextRequest) {
  if (process.env.IDEA_HUNT_STAGING_ID === '1') return NextResponse.json({error:'Use staging Ideaflow sign-in'}, {status:403});
  try {
    const { login, password } = await req.json();

    if (!login || !password) {
      return NextResponse.json({ error: 'All fields are required' }, { status: 400 });
    }

    const db = getDb();
    const user = await db
      .prepare('SELECT id, username, email, password_hash FROM users WHERE username = ? OR email = ?')
      .get(login, login) as { id: number; username: string; email: string; password_hash: string } | undefined;

    if (!user) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    const token = await createToken(user.id, user.username);
    const response = NextResponse.json({
      user: { id: user.id, username: user.username, email: user.email },
    });
    response.cookies.set({ ...COOKIE_OPTIONS, value: token });
    return response;
  } catch (err) {
    console.error('Login error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
