import { normalizeTags, readTags } from '@/lib/tags';
import { NextRequest, NextResponse } from 'next/server';
import getDb from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const period = searchParams.get('period') || 'all';
  const sort = searchParams.get('sort') || 'votes';
  const page = parseInt(searchParams.get('page') || '1');
  const limit = Math.min(parseInt(searchParams.get('limit') || '30'), 100);
  const offset = (page - 1) * limit;

  const db = getDb();
  const session = await getCurrentUser();

  let dateFilter = '';
  if (period === 'today') {
    dateFilter = "AND i.created_at >= datetime('now', '-1 day')";
  } else if (period === 'week') {
    dateFilter = "AND i.created_at >= datetime('now', '-7 days')";
  } else if (period === 'month') {
    dateFilter = "AND i.created_at >= datetime('now', '-30 days')";
  }

  const orderBy =
    sort === 'recent' ? 'i.created_at DESC, i.id ASC' : 'vote_count DESC, i.created_at DESC, i.id ASC';

  const queryParams: (string | number)[] = [];
  if (session) {
    queryParams.push(session.userId, session.userId);
  }
  queryParams.push(limit, offset);

  const ideas = await db
    .prepare(
      `
    SELECT
      i.id, i.title, i.description, i.tags, i.created_at, i.updated_at, i.is_anonymous,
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
    WHERE 1=1 ${dateFilter}
    GROUP BY i.id
    ORDER BY ${orderBy}
    LIMIT ? OFFSET ?
  `,
    )
    .all(...queryParams) as Array<Record<string, unknown>>;

  const total = await db
    .prepare(`SELECT COUNT(*) as count FROM ideas i WHERE 1=1 ${dateFilter}`)
    .get() as { count: number };

  return NextResponse.json({
    ideas: ideas.map((idea) => ({
      ...idea,
      tags: readTags(idea.tags),
      user_voted: !!(idea.user_voted as number),
    })),
    total: total.count,
    page,
    pages: Math.ceil(total.count / limit),
  });
}

export async function POST(req: NextRequest) {
  const session = await getCurrentUser();

  try {
    const { title, description, tags, anonymous } = await req.json();

    if (!title?.trim() || !description?.trim()) {
      return NextResponse.json(
        { error: 'Title and description are required' },
        { status: 400 },
      );
    }
    if (title.length > 200) {
      return NextResponse.json(
        { error: 'Title must be under 200 characters' },
        { status: 400 },
      );
    }

    const db = getDb();
    const isAnon = anonymous || !session;
    const authorId = isAnon ? null : session!.userId;
    const result = await db
      .prepare('INSERT INTO ideas (title, description, tags, author_id, is_anonymous) VALUES (?, ?, ?, ?, ?)')
      .run(title.trim(), description.trim(), JSON.stringify(normalizeTags(tags)), authorId, isAnon ? 1 : 0);

    return NextResponse.json({ id: result.lastInsertRowid }, { status: 201 });
  } catch (err) {
    console.error('Create idea error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
