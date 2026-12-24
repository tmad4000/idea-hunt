import { NextRequest, NextResponse } from 'next/server';
import getDb from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ error: 'Login required' }, { status: 401 });
  }

  const { id } = await params;
  const { url, description } = await req.json();

  if (!url?.trim()) {
    return NextResponse.json({ error: 'URL is required' }, { status: 400 });
  }

  const db = getDb();

  const idea = await db.prepare('SELECT id FROM ideas WHERE id = ?').get(id);
  if (!idea) {
    return NextResponse.json({ error: 'Idea not found' }, { status: 404 });
  }

  const result = await db
    .prepare(
      'INSERT INTO implementations (idea_id, user_id, url, description) VALUES (?, ?, ?, ?)',
    )
    .run(id, session.userId, url.trim(), (description || '').trim());

  return NextResponse.json(
    {
      id: result.lastInsertRowid,
      url: url.trim(),
      description: (description || '').trim(),
      user_id: session.userId,
      username: session.username,
      created_at: new Date().toISOString(),
    },
    { status: 201 },
  );
}
