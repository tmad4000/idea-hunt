import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import getDb from '@/lib/db';
import { createToken, COOKIE_OPTIONS } from '@/lib/auth';

export async function POST(req: NextRequest) {
  if (process.env.IDEA_HUNT_STAGING_ID === '1') return NextResponse.json({error:'Use staging Ideaflow sign-in'}, {status:403});
  try {
    const { username, email, password } = await req.json();

    if (!username || !email || !password) {
      return NextResponse.json({ error: 'All fields are required' }, { status: 400 });
    }
    if (username.length < 3 || username.length > 30) {
      return NextResponse.json({ error: 'Username must be 3-30 characters' }, { status: 400 });
    }
    if (!/^[a-zA-Z0-9_-]+$/.test(username)) {
      return NextResponse.json(
        { error: 'Username can only contain letters, numbers, hyphens, and underscores' },
        { status: 400 },
      );
    }
    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters' },
        { status: 400 },
      );
    }

    const db = getDb();
    const existing = await db
      .prepare('SELECT id FROM users WHERE username = ? OR email = ?')
      .get(username, email);
    if (existing) {
      return NextResponse.json({ error: 'Username or email already taken' }, { status: 409 });
    }

    const hash = await bcrypt.hash(password, 12);
    const result = await db
      .prepare('INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)')
      .run(username, email, hash);

    const token = await createToken(Number(result.lastInsertRowid), username);
    const response = NextResponse.json({
      user: { id: result.lastInsertRowid, username, email },
    });
    response.cookies.set({ ...COOKIE_OPTIONS, value: token });
    return response;
  } catch (err) {
    console.error('Register error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
