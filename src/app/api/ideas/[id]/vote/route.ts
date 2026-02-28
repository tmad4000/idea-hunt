import { NextRequest, NextResponse } from 'next/server';
import getDb from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ error: 'Login required' }, { status: 401 });
  }

  const { id } = await params;
  const db = getDb();

  const idea = db.prepare('SELECT id FROM ideas WHERE id = ?').get(id);
  if (!idea) {
    return NextResponse.json({ error: 'Idea not found' }, { status: 404 });
  }

  const existing = db
    .prepare('SELECT id FROM votes WHERE idea_id = ? AND user_id = ?')
    .get(id, session.userId) as { id: number } | undefined;

  if (existing) {
    db.prepare('DELETE FROM votes WHERE id = ?').run(existing.id);
  } else {
    db.prepare('INSERT INTO votes (idea_id, user_id) VALUES (?, ?)').run(id, session.userId);
  }

  const count = db
    .prepare('SELECT COUNT(*) as count FROM votes WHERE idea_id = ?')
    .get(id) as { count: number };

  return NextResponse.json({
    voted: !existing,
    count: count.count,
  });
}
