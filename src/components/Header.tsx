'use client';

import Link from 'next/link';
import { useAuth } from './AuthContext';

export default function Header() {
  const { user, loading, logout } = useAuth();

  return (
    <header className="header">
      <div className="header-inner">
        <Link href="/" className="logo">
          <span className="logo-icon">&#9670;</span>
          <span className="logo-text">Idea Hunt</span>
        </Link>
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
