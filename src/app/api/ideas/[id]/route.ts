import { readTags } from '@/lib/tags';
import { NextRequest, NextResponse } from 'next/server';
import getDb from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const db = getDb();
  const session = await getCurrentUser();

  const queryParams: (string | number)[] = [];
  if (session) {
    queryParams.push(session.userId, session.userId);
  }
  queryParams.push(id);

  const idea = await db
    .prepare(
      `
    SELECT
      i.id, i.title, i.description, i.tags, i.created_at, i.updated_at, i.is_anonymous,
      u.id as author_id, CASE WHEN i.is_anonymous = 1 THEN 'anonymous' ELSE COALESCE(u.username, 'anonymous') END as author_username,
      COUNT(DISTINCT v.id) as vote_count
      ${session ? `, MAX(CASE WHEN uv.user_id = ? THEN 1 ELSE 0 END) as user_voted` : ', 0 as user_voted'}
    FROM ideas i
    LEFT JOIN users u ON i.author_id = u.id
    LEFT JOIN votes v ON v.idea_id = i.id
    ${session ? 'LEFT JOIN votes uv ON uv.idea_id = i.id AND uv.user_id = ?' : ''}
    WHERE i.id = ?
    GROUP BY i.id
  `,
    )
    .get(...queryParams) as Record<string, unknown> | undefined;

  if (!idea) {
    return NextResponse.json({ error: 'Idea not found' }, { status: 404 });
  }

  const comments = await db
    .prepare(
      `
    SELECT c.id, c.content, c.parent_id, c.created_at,
           u.id as author_id, u.username as author_username
    FROM comments c
    JOIN users u ON c.author_id = u.id
    WHERE c.idea_id = ?
    ORDER BY c.created_at ASC
  `,
    )
    .all(id);

  const implementations = await db
    .prepare(
      `
    SELECT impl.id, impl.url, impl.description, impl.created_at,
           u.id as user_id, u.username
    FROM implementations impl
    JOIN users u ON impl.user_id = u.id
    WHERE impl.idea_id = ?
    ORDER BY impl.created_at ASC
  `,
    )
    .all(id);

  return NextResponse.json({
    idea: {
      ...idea,
      tags: readTags(idea.tags),
      user_voted: !!(idea.user_voted as number),
    },
    comments,
    implementations,
  });
}
