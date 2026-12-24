'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useAuth } from './AuthContext';
import { useRouter } from 'next/navigation';

interface IdeaCardProps {
  idea: {
    id: number;
    title: string;
    description: string;
    tags: string[];
    created_at: string;
    author_id: number;
    author_username: string;
    vote_count: number;
    comment_count: number;
    implementation_count: number;
    user_voted: boolean;
  };
  rank?: number;
}

function getTimeAgo(dateStr: string): string {
  const date = new Date(dateStr.includes('T') ? dateStr : dateStr + 'Z');
  const now = new Date();
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  if (seconds < 60) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
  if (seconds < 2592000) return `${Math.floor(seconds / 604800)}w ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function IdeaCard({ idea, rank }: IdeaCardProps) {
  const { user } = useAuth();
  const router = useRouter();
  const [votes, setVotes] = useState(idea.vote_count);
  const [voted, setVoted] = useState(idea.user_voted);
  const [voting, setVoting] = useState(false);

  const handleVote = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!user) {
      router.push('/login');
      return;
    }

    if (voting) return;
    setVoting(true);

    const prevVoted = voted;
    const prevVotes = votes;
    setVoted(!voted);
    setVotes(voted ? votes - 1 : votes + 1);

    try {
      const res = await fetch(`/api/ideas/${idea.id}/vote`, { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        setVotes(data.count);
        setVoted(data.voted);
      } else {
        setVoted(prevVoted);
        setVotes(prevVotes);
      }
    } catch {
      setVoted(prevVoted);
      setVotes(prevVotes);
    } finally {
      setVoting(false);
    }
  };

  const timeAgo = getTimeAgo(idea.created_at);
  const excerpt =
    idea.description.length > 140 ? idea.description.slice(0, 140) + '...' : idea.description;

  return (
    <div className="idea-card">
      <button
        className={`vote-btn ${voted ? 'voted' : ''}`}
        onClick={handleVote}
        aria-label={voted ? 'Remove vote' : 'Upvote'}
      >
        <svg className="vote-arrow" viewBox="0 0 24 24" width="20" height="20">
          <path d="M12 4L3 15h18L12 4z" fill="currentColor" />
        </svg>
        <span className="vote-count">{votes}</span>
      </button>
      <Link href={`/idea/${idea.id}`} className="idea-content">
        <div className="idea-header">
          {rank !== undefined && <span className="idea-rank">#{rank}</span>}
          <h2 className="idea-title">{idea.title}</h2>
        </div>
        <p className="idea-excerpt">{excerpt}</p>
        <div className="idea-meta">
          {idea.tags.length > 0 && (
            <div className="idea-tags">
              {idea.tags.slice(0, 3).map((tag) => (
                <span key={tag} className="tag">
                  {tag}
                </span>
              ))}
            </div>
          )}
          <div className="idea-info">
            {idea.author_username === 'anonymous' ? (
              <span className="idea-author">anonymous</span>
            ) : (
              <Link href={`/profile/${idea.author_username}`} className="idea-author-link" onClick={(e) => e.stopPropagation()}>@{idea.author_username}</Link>
            )}
            <span className="idea-sep">&middot;</span>
            <span className="idea-time">{timeAgo}</span>
            {idea.comment_count > 0 && (
              <>
                <span className="idea-sep">&middot;</span>
                <span className="idea-comments">
                  {idea.comment_count} {idea.comment_count === 1 ? 'comment' : 'comments'}
                </span>
              </>
            )}
            {idea.implementation_count > 0 && (
              <>
                <span className="idea-sep">&middot;</span>
                <span className="idea-implementations">
                  &#10003; {idea.implementation_count} built
                </span>
              </>
            )}
          </div>
        </div>
      </Link>
    </div>
  );
}
