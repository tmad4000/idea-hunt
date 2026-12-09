'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

interface User {
  id: number;
  username: string;
  email: string;
  bio?: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (login: string, password: string) => Promise<void>;
  register: (username: string, email: string, password: string) => Promise<void>;
  hosted:boolean;
  logout: (localOnly?:boolean) => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

let checkedThisPage = false;
const silentReturnKey = "ih_silent_return";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const [hosted,setHosted]=useState(false);
  const [marker,setMarker]=useState('');
  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me');
      const data = await res.json();
      setUser(data.user);setMarker(data.logoutMarker||'');setHosted(Boolean(data.hosted));
      if (data.user) {
        try { sessionStorage.removeItem(silentReturnKey); } catch { /* Storage is optional for a member. */ }
      } else if (data.autoSignIn && !checkedThisPage && window.top === window.self) {
        checkedThisPage = true;
        if (sessionStorage.getItem(silentReturnKey)) {
          sessionStorage.removeItem(silentReturnKey);
        } else {
          sessionStorage.setItem(silentReturnKey, '1');
          const next = location.pathname + location.search + location.hash;
          location.replace('/api/auth/ideaflow/start?silent=1&next=' + encodeURIComponent(next));
        }
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (loginVal: string, password: string) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ login: loginVal, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    setUser(data.user);
  };

  const register = async (username: string, email: string, password: string) => {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    setUser(data.user);
  };

  const logout = async (localOnly=false) => {
    const res=await fetch('/api/auth/logout'+(localOnly?'?scope=local':''),{method:'POST',headers:{'x-idea-hunt-session':marker}});
    if(!res.ok)throw Error('Refresh and try signing out again.');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, hosted, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
