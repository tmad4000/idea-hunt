'use client';

import { useState } from 'react';
import { useAuth } from '@/components/AuthContext';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function SubmitPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [anonymous, setAnonymous] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showAuthPrompt, setShowAuthPrompt] = useState(false);

  const addTag = () => {
    const tag = tagInput.trim().toLowerCase();
    if (tag && !tags.includes(tag) && tags.length < 5) {
      setTags([...tags, tag]);
      setTagInput('');
    }
  };

  const removeTag = (tag: string) => {
    setTags(tags.filter((t) => t !== tag));
  };

  const submitIdea = async (asAnonymous: boolean) => {
    setError('');
    setSubmitting(true);
    setShowAuthPrompt(false);
    try {
      const res = await fetch('/api/ideas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description, tags, anonymous: asAnonymous }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      router.push(`/idea/${data.id}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    if (!user && !loading) {
      setShowAuthPrompt(true);
      return;
    }

    await submitIdea(anonymous);
  };

  return (
    <main className="main">
      <div className="submit-page">
        <h1 className="page-title">Share an Idea</h1>
        <p className="page-subtitle">What systemic change would make the world better?</p>

        <form onSubmit={handleSubmit} className="submit-form">
          {error && <div className="error-msg">{error}</div>}

          <div className="form-group">
            <label className="label">Title</label>
            <input
              type="text"
              placeholder="A concise name for your idea"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="input"
              maxLength={200}
              required
            />
          </div>

          <div className="form-group">
            <label className="label">Description</label>
            <textarea
              placeholder="Describe your idea in detail. What problem does it solve? How would it work? Why is it important?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="textarea"
              rows={8}
              required
            />
          </div>

          <div className="form-group">
            <label className="label">
              Tags <span className="label-hint">(up to 5)</span>
            </label>
            <div className="tag-input-wrapper">
              <input
                type="text"
                placeholder="Add a tag and press Enter"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addTag();
                  }
                }}
                className="input"
              />
            </div>
            {tags.length > 0 && (
              <div className="idea-tags" style={{ marginTop: '0.5rem' }}>
                {tags.map((tag) => (
                  <span key={tag} className="tag removable" onClick={() => removeTag(tag)}>
                    {tag} &times;
                  </span>
                ))}
              </div>
            )}
          </div>

          {user && (
            <div className="form-group">
              <label className="anon-toggle">
                <input
                  type="checkbox"
                  checked={anonymous}
                  onChange={(e) => setAnonymous(e.target.checked)}
                />
                <span className="anon-toggle-label">Post anonymously</span>
                <span className="label-hint">Your name won&apos;t be shown</span>
              </label>
            </div>
          )}

          <button type="submit" className="btn btn-accent btn-lg" disabled={submitting}>
            {submitting ? 'Publishing...' : 'Publish Idea'}
          </button>
        </form>

        {showAuthPrompt && (
          <div className="auth-modal-overlay" onClick={() => setShowAuthPrompt(false)}>
            <div className="auth-modal" onClick={(e) => e.stopPropagation()}>
              <h2>How would you like to post?</h2>
              <p className="auth-modal-subtitle">Sign in to build your profile, or post anonymously.</p>
              <div className="auth-modal-actions">
                <Link href={`/login?redirect=/submit`} className="btn btn-accent">
                  Sign in
                </Link>
                <Link href={`/register?redirect=/submit`} className="btn btn-outline">
                  Create account
                </Link>
                <button
                  className="btn btn-ghost"
                  onClick={() => submitIdea(true)}
                  disabled={submitting}
                >
                  {submitting ? 'Publishing...' : 'Post anonymously'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
