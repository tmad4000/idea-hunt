import { Metadata } from 'next';
import getDb from '@/lib/db';
import IdeaDetail from './IdeaDetail';

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const db = getDb();

  const idea = await db
    .prepare(
      `
    SELECT i.title, i.description, u.username as author_username,
           COUNT(v.id) as vote_count
    FROM ideas i
    JOIN users u ON i.author_id = u.id
    LEFT JOIN votes v ON v.idea_id = i.id
    WHERE i.id = ?
    GROUP BY i.id
  `,
    )
    .get(id) as
    | { title: string; description: string; author_username: string; vote_count: number }
    | undefined;

  if (!idea) {
    return { title: 'Idea not found — Idea Hunt' };
  }

  const desc =
    idea.description.length > 160 ? idea.description.slice(0, 157) + '...' : idea.description;

  return {
    title: `${idea.title} — Idea Hunt`,
    description: desc,
    openGraph: {
      title: `${idea.title} (${idea.vote_count} votes)`,
      description: `${desc}\n\nBy @${idea.author_username} on Idea Hunt`,
      type: 'article',
      siteName: 'Idea Hunt',
    },
    twitter: {
      card: 'summary',
      title: `${idea.title} (${idea.vote_count} votes)`,
      description: desc,
    },
  };
}

export default async function IdeaPage({ params }: Props) {
  const { id } = await params;
  return <IdeaDetail id={id} />;
}
