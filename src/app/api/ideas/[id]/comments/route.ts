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
  const { content, parentId } = await req.json();

  if (!content?.trim()) {
    return NextResponse.json({ error: 'Comment cannot be empty' }, { status: 400 });
  }

  const db = getDb();

  const idea = await db.prepare('SELECT id FROM ideas WHERE id = ?').get(id);
  if (!idea) {
    return NextResponse.json({ error: 'Idea not found' }, { status: 404 });
  }

  const result = await db
    .prepare(
      'INSERT INTO comments (idea_id, author_id, parent_id, content) VALUES (?, ?, ?, ?)',
    )
    .run(id, session.userId, parentId || null, content.trim());

  return NextResponse.json(
    {
      id: result.lastInsertRowid,
      content: content.trim(),
      parent_id: parentId || null,
      author_id: session.userId,
      author_username: session.username,
      created_at: new Date().toISOString(),
    },
    { status: 201 },
  );
}
