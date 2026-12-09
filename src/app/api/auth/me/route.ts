import {cookies} from 'next/headers';
import {marker,opaque} from '@/lib/browser-session';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import getDb from '@/lib/db';

export async function GET() {
  const session = await getCurrentUser();
  const jar=await cookies(),key=jar.get('ih_token')?.value;
  if (!session) {
    return NextResponse.json({user:null,autoSignIn:process.env.IDEAFLOW_AUTO_SIGNIN==='1' && !jar.has('ih_sso_hold')});
  }

  const db = getDb();
  const user = await db
    .prepare('SELECT id, username, email, bio, created_at FROM users WHERE id = ?')
    .get(session.userId);

  if (!user) {
    return NextResponse.json({ user: null });
  }

  return NextResponse.json({user,hosted:process.env.IDEA_HUNT_STAGING_ID==='1',logoutMarker:opaque(key)?marker(key):undefined});
}
