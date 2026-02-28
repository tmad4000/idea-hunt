'use client';

import { useState, useEffect, use } from 'react';
import { useAuth } from '@/components/AuthContext';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

function getTimeAgo(dateStr: string): string {
  const date = new Date(dateStr.includes('T') ? dateStr : dateStr + 'Z');
  const now = new Date();
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  if (seconds < 60) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

interface Idea {
  id: number;
  title: string;
  description: string;
  tags: string[];
  created_at: string;
  author_id: number;
  author_username: string;
  vote_count: number;
  user_voted: boolean;
}

interface Comment {
  id: number;
  content: string;
  parent_id: number | null;
  created_at: string;
  author_id: number;
  author_username: string;
}

interface Implementation {
  id: number;
  url: string;
  description: string;
  created_at: string;
  user_id: number;
  username: string;
}

export default function IdeaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { user } = useAuth();
  const router = useRouter();

  const [idea, setIdea] = useState<Idea | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [implementations, setImplementations] = useState<Implementation[]>([]);
  const [loading, setLoading] = useState(true);
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [showClaimForm, setShowClaimForm] = useState(false);
  const [claimUrl, setClaimUrl] = useState('');
  const [claimDesc, setClaimDesc] = useState('');
  const [voted, setVoted] = useState(false);
  const [voteCount, setVoteCount] = useState(0);

  useEffect(() => {
    fetch(`/api/ideas/${id}`)
      .then((res) => {
        if (!res.ok) throw new Error('Not found');
        return res.json();
      })
      .then((data) => {
        setIdea(data.idea);
        setComments(data.comments);
        setImplementations(data.implementations);
        setVoted(data.idea.user_voted);
        setVoteCount(data.idea.vote_count);
      })
      .catch(() => router.push('/'))
      .finally(() => setLoading(false));
  }, [id, router]);

  const handleVote = async () => {
    if (!user) {
      router.push('/login');
      return;
    }
    setVoted(!voted);
    setVoteCount(voted ? voteCount - 1 : voteCount + 1);
    try {
      const res = await fetch(`/api/ideas/${id}/vote`, { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        setVoteCount(data.count);
        setVoted(data.voted);
      }
    } catch {
      /* revert handled by next render */
    }
  };

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim() || submittingComment) return;
    setSubmittingComment(true);
    try {
      const res = await fetch(`/api/ideas/${id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: commentText }),
      });
      if (res.ok) {
        const comment = await res.json();
        setComments([...comments, comment]);
        setCommentText('');
      }
    } catch {
      /* silent */
    }
    setSubmittingComment(false);
  };

  const handleClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimUrl.trim()) return;
    try {
      const res = await fetch(`/api/ideas/${id}/claim`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: claimUrl, description: claimDesc }),
      });
      if (res.ok) {
        const impl = await res.json();
        setImplementations([...implementations, impl]);
        setClaimUrl('');
        setClaimDesc('');
        setShowClaimForm(false);
      }
    } catch {
      /* silent */
    }
  };

  if (loading) {
    return (
      <main className="main">
        <div className="loading">
          <div className="loading-spinner" />
        </div>
      </main>
    );
  }

  if (!idea) return null;

  return (
    <main className="main">
      <div className="idea-detail">
        <div className="idea-detail-header">
          <button className={`vote-btn large ${voted ? 'voted' : ''}`} onClick={handleVote}>
            <svg className="vote-arrow" viewBox="0 0 24 24" width="28" height="28">
              <path d="M12 4L3 15h18L12 4z" fill="currentColor" />
            </svg>
            <span className="vote-count">{voteCount}</span>
          </button>
          <div>
            <h1 className="idea-detail-title">{idea.title}</h1>
            <div className="idea-detail-meta">
              <Link href={`/profile/${idea.author_username}`} className="idea-author-link">
                @{idea.author_username}
              </Link>
              <span className="idea-sep">&middot;</span>
              <time className="idea-time" dateTime={idea.created_at}>
                {new Date(idea.created_at + 'Z').toLocaleDateString('en-US', {
                  month: 'long',
                  day: 'numeric',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </time>
            </div>
            {idea.tags.length > 0 && (
              <div className="idea-tags" style={{ marginTop: '0.75rem' }}>
                {idea.tags.map((tag: string) => (
                  <span key={tag} className="tag">
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="idea-detail-body">
          {idea.description.split('\n').map((para: string, i: number) => (
            <p key={i}>{para}</p>
          ))}
        </div>

        <div className="provenance-box">
          <div className="provenance-label">Provenance</div>
          <p className="provenance-text">
            This idea was published by <strong>@{idea.author_username}</strong> on{' '}
            <strong>
              {new Date(idea.created_at + 'Z').toLocaleDateString('en-US', {
                month: 'long',
                day: 'numeric',
                year: 'numeric',
              })}
            </strong>
            . This timestamp serves as a verifiable record of when the idea was first shared.
          </p>
        </div>

        {/* Implementations */}
        <section className="implementations-section">
          <h2 className="section-title">
            Implementations
            {implementations.length > 0 && (
              <span className="section-count">{implementations.length}</span>
            )}
          </h2>

          {implementations.length > 0 ? (
            <div className="implementations-list">
              {implementations.map((impl) => (
                <div key={impl.id} className="implementation-card">
                  <div className="impl-header">
                    <span className="impl-check">&#10003;</span>
                    <span className="impl-user">Built by @{impl.username}</span>
                    <span className="idea-sep">&middot;</span>
                    <span className="idea-time">
                      {new Date(
                        impl.created_at.includes('Z') ? impl.created_at : impl.created_at + 'Z',
                      ).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                  <a
                    href={impl.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="impl-url"
                  >
                    {impl.url}
                  </a>
                  {impl.description && <p className="impl-desc">{impl.description}</p>}
                </div>
              ))}
            </div>
          ) : (
            <p className="empty-text">No one has built this yet.</p>
          )}

          {user && !showClaimForm && (
            <button className="btn btn-outline" onClick={() => setShowClaimForm(true)}>
              I built this
            </button>
          )}

          {showClaimForm && (
            <form onSubmit={handleClaim} className="claim-form">
              <input
                type="url"
                placeholder="Link to your implementation"
                value={claimUrl}
                onChange={(e) => setClaimUrl(e.target.value)}
                className="input"
                required
              />
              <textarea
                placeholder="Brief description (optional)"
                value={claimDesc}
                onChange={(e) => setClaimDesc(e.target.value)}
                className="textarea"
                rows={2}
              />
              <div className="form-actions">
                <button type="submit" className="btn btn-accent">
                  Submit
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setShowClaimForm(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </section>

        {/* Comments */}
        <section className="comments-section">
          <h2 className="section-title">
            Discussion
            {comments.length > 0 && <span className="section-count">{comments.length}</span>}
          </h2>

          {user ? (
            <form onSubmit={handleComment} className="comment-form">
              <textarea
                placeholder="Share your thoughts..."
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                className="textarea"
                rows={3}
              />
              <button
                type="submit"
                className="btn btn-accent"
                disabled={!commentText.trim() || submittingComment}
              >
                {submittingComment ? 'Posting...' : 'Comment'}
              </button>
            </form>
          ) : (
            <p className="login-prompt">
              <Link href="/login">Sign in</Link> to join the discussion.
            </p>
          )}

          <div className="comments-list">
            {comments.map((comment) => (
              <div key={comment.id} className="comment">
                <div className="comment-header">
                  <Link
                    href={`/profile/${comment.author_username}`}
                    className="comment-author"
                  >
                    @{comment.author_username}
                  </Link>
                  <span className="idea-sep">&middot;</span>
                  <span className="idea-time">{getTimeAgo(comment.created_at)}</span>
                </div>
                <p className="comment-body">{comment.content}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
