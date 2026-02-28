'use client';

import { useState, useEffect, use } from 'react';
import IdeaCard from '@/components/IdeaCard';
import Link from 'next/link';

interface ProfileUser {
  id: number;
  username: string;
  bio: string;
  created_at: string;
}

interface Impl {
  id: number;
  url: string;
  description: string;
  created_at: string;
  idea_title: string;
  idea_id: number;
}

export default function ProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = use(params);
  const [profile, setProfile] = useState<ProfileUser | null>(null);
  const [ideas, setIdeas] = useState<Array<Record<string, unknown>>>([]);
  const [implementations, setImplementations] = useState<Impl[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'ideas' | 'implemented'>('ideas');

  useEffect(() => {
    fetch(`/api/profile/${username}`)
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((data) => {
        setProfile(data.user);
        setIdeas(data.ideas);
        setImplementations(data.implementations);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [username]);

  if (loading) {
    return (
      <main className="main">
        <div className="loading">
          <div className="loading-spinner" />
        </div>
      </main>
    );
  }

  if (!profile) {
    return (
      <main className="main">
        <div className="empty">
          <p className="empty-text">User not found.</p>
        </div>
      </main>
    );
  }

  return (
    <main className="main">
      <div className="profile-page">
        <div className="profile-header">
          <div className="profile-avatar">{profile.username[0].toUpperCase()}</div>
          <div>
            <h1 className="profile-username">@{profile.username}</h1>
            {profile.bio && <p className="profile-bio">{profile.bio}</p>}
            <p className="profile-joined">
              Joined{' '}
              {new Date(profile.created_at + 'Z').toLocaleDateString('en-US', {
                month: 'long',
                year: 'numeric',
              })}
            </p>
          </div>
        </div>

        <div className="profile-stats">
          <div className="stat">
            <span className="stat-value">{ideas.length}</span>
            <span className="stat-label">Ideas</span>
          </div>
          <div className="stat">
            <span className="stat-value">{implementations.length}</span>
            <span className="stat-label">Built</span>
          </div>
        </div>

        <div className="profile-tabs">
          <button
            className={`filter-btn ${tab === 'ideas' ? 'active' : ''}`}
            onClick={() => setTab('ideas')}
          >
            Ideas
          </button>
          <button
            className={`filter-btn ${tab === 'implemented' ? 'active' : ''}`}
            onClick={() => setTab('implemented')}
          >
            Implemented
          </button>
        </div>

        <div className="ideas-list">
          {tab === 'ideas' &&
            ideas.map((idea) => (
              <IdeaCard
                key={idea.id as number}
                idea={idea as Parameters<typeof IdeaCard>[0]['idea']}
              />
            ))}
          {tab === 'implemented' &&
            (implementations.length > 0 ? (
              implementations.map((impl) => (
                <div key={impl.id} className="implementation-card">
                  <div className="impl-header">
                    <span className="impl-check">&#10003;</span>
                    <span>
                      Built:{' '}
                      <Link href={`/idea/${impl.idea_id}`} style={{ color: 'var(--accent)' }}>
                        {impl.idea_title}
                      </Link>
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
              ))
            ) : (
              <p className="empty-text" style={{ paddingTop: '1.5rem' }}>
                No implementations yet.
              </p>
            ))}
        </div>
      </div>
    </main>
  );
}
