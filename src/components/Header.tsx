'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from './AuthContext';

export default function Header() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const [query, setQuery] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      router.push(`/search?q=${encodeURIComponent(query.trim())}`);
      setQuery('');
    }
  };

  return (
    <header className="header">
      <div className="header-inner">
        <Link href="/" className="logo">
          <span className="logo-icon">&#9670;</span>
          <span className="logo-text">Idea Hunt</span>
        </Link>
        <form onSubmit={handleSearch} className="header-search">
          <input
            type="text"
            placeholder="Search ideas..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="header-search-input"
          />
        </form>
        <div className="header-right">
          {!loading &&
            (user ? (
              <>
                <Link href="/submit" className="btn btn-accent btn-sm">
                  + Submit Idea
                </Link>
                <Link href={`/profile/${user.username}`} className="header-user">
                  @{user.username}
                </Link>
                <button onClick={logout} className="header-link">
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className="header-link">
                  Sign in
                </Link>
                <Link href="/register" className="btn btn-accent btn-sm">
                  Join
                </Link>
              </>
            ))}
        </div>
      </div>
    </header>
  );
}
