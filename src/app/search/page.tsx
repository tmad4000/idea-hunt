'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import IdeaCard from '@/components/IdeaCard';

function SearchContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const q = searchParams.get('q') || '';
  const [query, setQuery] = useState(q);
  const [ideas, setIdeas] = useState<Array<Record<string, unknown>>>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (q) {
      setLoading(true);
      fetch(`/api/search?q=${encodeURIComponent(q)}`)
        .then((res) => res.json())
        .then((data) => setIdeas(data.ideas))
        .catch(() => {})
        .finally(() => setLoading(false));
    } else {
      setIdeas([]);
    }
  }, [q]);

  useEffect(() => {
    setQuery(q);
  }, [q]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      router.push(`/search?q=${encodeURIComponent(query.trim())}`);
    }
  };

  return (
    <>
      <form onSubmit={handleSearch} className="search-form-page">
        <input
          type="text"
          placeholder="Search ideas..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="input search-input-large"
          autoFocus
        />
        <button type="submit" className="btn btn-accent">
          Search
        </button>
      </form>

      {q && (
        <p className="search-meta">
          {loading
            ? 'Searching...'
            : `${ideas.length} result${ideas.length !== 1 ? 's' : ''} for \u201c${q}\u201d`}
        </p>
      )}

      <div className="ideas-list">
        {ideas.map((idea) => (
          <IdeaCard
            key={idea.id as number}
            idea={idea as Parameters<typeof IdeaCard>[0]['idea']}
          />
        ))}
      </div>

      {!loading && q && ideas.length === 0 && (
        <div className="empty">
          <p className="empty-text">No ideas match your search.</p>
        </div>
      )}
    </>
  );
}

export default function SearchPage() {
  return (
    <main className="main">
      <div className="search-page">
        <h1 className="page-title">Search Ideas</h1>
        <Suspense
          fallback={
            <div className="loading">
              <div className="loading-spinner" />
            </div>
          }
        >
          <SearchContent />
        </Suspense>
      </div>
    </main>
  );
}
