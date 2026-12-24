import { readTags } from '@/lib/tags';
import { NextRequest, NextResponse } from 'next/server';
import getDb from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ username: string }> },
) {
  const { username } = await params;
  const db = getDb();
  const session = await getCurrentUser();

  const user = await db
    .prepare('SELECT id, username, bio, created_at FROM users WHERE username = ?')
    .get(username) as { id: number; username: string; bio: string; created_at: string } | undefined;

  if (!user) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 });
  }

  const queryParams: (string | number)[] = [];
  if (session) {
    queryParams.push(session.userId, session.userId);
  }
  queryParams.push(user.id);

  const ideas = await db
    .prepare(
      `
    SELECT
      i.id, i.title, i.description, i.tags, i.created_at,
      u.id as author_id, u.username as author_username,
      COUNT(DISTINCT v.id) as vote_count,
      COUNT(DISTINCT c.id) as comment_count,
      COUNT(DISTINCT impl.id) as implementation_count
      ${session ? `, MAX(CASE WHEN uv.user_id = ? THEN 1 ELSE 0 END) as user_voted` : ', 0 as user_voted'}
    FROM ideas i
    JOIN users u ON i.author_id = u.id
    LEFT JOIN votes v ON v.idea_id = i.id
    LEFT JOIN comments c ON c.idea_id = i.id
    LEFT JOIN implementations impl ON impl.idea_id = i.id
    ${session ? 'LEFT JOIN votes uv ON uv.idea_id = i.id AND uv.user_id = ?' : ''}
    WHERE i.author_id = ?
    GROUP BY i.id
    ORDER BY vote_count DESC, i.id ASC
  `,
    )
    .all(...queryParams) as Array<Record<string, unknown>>;

  const implementations = await db
    .prepare(
      `
    SELECT impl.id, impl.url, impl.description, impl.created_at,
           i.title as idea_title, i.id as idea_id
    FROM implementations impl
    JOIN ideas i ON impl.idea_id = i.id
    WHERE impl.user_id = ?
    ORDER BY impl.created_at DESC
  `,
    )
    .all(user.id);

  return NextResponse.json({
    user,
    ideas: ideas.map((idea) => ({
      ...idea,
      tags: readTags(idea.tags),
      user_voted: !!(idea.user_voted as number),
    })),
    implementations,
  });
}
