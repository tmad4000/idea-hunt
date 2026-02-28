'use client';

import { useState, useEffect } from 'react';
import IdeaCard from '@/components/IdeaCard';

type Period = 'today' | 'week' | 'month' | 'all';

export default function Home() {
  const [ideas, setIdeas] = useState<Array<Record<string, unknown>>>([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<Period>('all');
  const [sort, setSort] = useState('votes');

  useEffect(() => {
    setLoading(true);
    fetch(`/api/ideas?period=${period}&sort=${sort}`)
      .then((res) => res.json())
      .then((data) => setIdeas(data.ideas))
      .catch((err) => console.error('Failed to fetch ideas:', err))
      .finally(() => setLoading(false));
  }, [period, sort]);

  return (
    <main className="main">
      <div className="hero">
        <h1 className="hero-title">Ideas that change the world</h1>
        <p className="hero-subtitle">Discover, share, and develop ideas worth building</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <button
            className={`filter-btn ${sort === 'votes' ? 'active' : ''}`}
            onClick={() => setSort('votes')}
          >
            Trending
          </button>
          <button
            className={`filter-btn ${sort === 'recent' ? 'active' : ''}`}
            onClick={() => setSort('recent')}
          >
            New
          </button>
        </div>
        <div className="filter-group">
          {(['today', 'week', 'month', 'all'] as Period[]).map((p) => (
            <button
              key={p}
              className={`filter-btn ${period === p ? 'active' : ''}`}
              onClick={() => setPeriod(p)}
            >
              {p === 'all'
                ? 'All Time'
                : p === 'today'
                  ? 'Today'
                  : p === 'week'
                    ? 'This Week'
                    : 'This Month'}
            </button>
          ))}
        </div>
      </div>

      <div className="ideas-list">
        {loading ? (
          <div className="loading">
            <div className="loading-spinner" />
          </div>
        ) : ideas.length === 0 ? (
          <div className="empty">
            <p className="empty-text">No ideas yet. Be the first to share one.</p>
          </div>
        ) : (
          ideas.map((idea, i) => (
            <IdeaCard
              key={idea.id as number}
              idea={idea as Parameters<typeof IdeaCard>[0]['idea']}
              rank={sort === 'votes' ? i + 1 : undefined}
            />
          ))
        )}
      </div>
    </main>
  );
}
