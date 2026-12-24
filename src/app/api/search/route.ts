import { readTags } from '@/lib/tags';
import { NextRequest, NextResponse } from 'next/server';
import getDb from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get('q')?.trim();

  if (!q) {
    return NextResponse.json({ ideas: [], query: '' });
  }

  const db = getDb();
  const session = await getCurrentUser();
  const pattern = `%${q}%`;

  const queryParams: (string | number)[] = [];
  if (session) {
    queryParams.push(session.userId, session.userId);
  }
  queryParams.push(pattern, pattern, pattern);

  const ideas = await db
    .prepare(
      `
    SELECT
      i.id, i.title, i.description, i.tags, i.created_at, i.is_anonymous,
      u.id as author_id, CASE WHEN i.is_anonymous = 1 THEN 'anonymous' ELSE COALESCE(u.username, 'anonymous') END as author_username,
      COUNT(DISTINCT v.id) as vote_count,
      COUNT(DISTINCT c.id) as comment_count,
      COUNT(DISTINCT impl.id) as implementation_count
      ${session ? `, MAX(CASE WHEN uv.user_id = ? THEN 1 ELSE 0 END) as user_voted` : ', 0 as user_voted'}
    FROM ideas i
    LEFT JOIN users u ON i.author_id = u.id
    LEFT JOIN votes v ON v.idea_id = i.id
    LEFT JOIN comments c ON c.idea_id = i.id
    LEFT JOIN implementations impl ON impl.idea_id = i.id
    ${session ? 'LEFT JOIN votes uv ON uv.idea_id = i.id AND uv.user_id = ?' : ''}
    WHERE i.title LIKE ? OR i.description LIKE ? OR i.tags LIKE ?
    GROUP BY i.id
    ORDER BY vote_count DESC, i.created_at DESC
    LIMIT 50
  `,
    )
    .all(...queryParams) as Array<Record<string, unknown>>;

  return NextResponse.json({
    ideas: ideas.map((idea) => ({
      ...idea,
      tags: readTags(idea.tags),
      user_voted: !!(idea.user_voted as number),
    })),
    query: q,
  });
}
