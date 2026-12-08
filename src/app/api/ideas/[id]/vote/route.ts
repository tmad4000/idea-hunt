import { NextRequest, NextResponse } from 'next/server';
import getDb from '@/lib/db';
import { transaction } from '@/lib/pg';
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
  if (process.env.IDEA_HUNT_STORE === 'postgres') {
    const result = await transaction(async client => {
      const idea = await client.query('SELECT id FROM ideas WHERE id=$1 FOR UPDATE', [id]);
      if (!idea.rowCount) return null;
      const removed = await client.query('DELETE FROM votes WHERE idea_id=$1 AND user_id=$2', [id, session.userId]);
      if (!removed.rowCount) await client.query('INSERT INTO votes(idea_id,user_id) VALUES($1,$2)', [id, session.userId]);
      const count = await client.query('SELECT count(*)::integer AS count FROM votes WHERE idea_id=$1', [id]);
      return {voted: !removed.rowCount, count: count.rows[0].count};
    });
    return result ? NextResponse.json(result) : NextResponse.json({error:'Idea not found'}, {status:404});
  }
  const db = getDb();

  const idea = await db.prepare('SELECT id FROM ideas WHERE id = ?').get(id);
  if (!idea) {
    return NextResponse.json({ error: 'Idea not found' }, { status: 404 });
  }

  const existing = await db
    .prepare('SELECT id FROM votes WHERE idea_id = ? AND user_id = ?')
    .get(id, session.userId) as { id: number } | undefined;

  if (existing) {
    await db.prepare('DELETE FROM votes WHERE id = ?').run(existing.id);
  } else {
    await db.prepare('INSERT INTO votes (idea_id, user_id) VALUES (?, ?)').run(id, session.userId);
  }

  const count = await db
    .prepare('SELECT COUNT(*) as count FROM votes WHERE idea_id = ?')
    .get(id) as { count: number };

  return NextResponse.json({
    voted: !existing,
    count: count.count,
  });
}
