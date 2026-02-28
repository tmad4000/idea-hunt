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
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/ideas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description, tags }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      router.push(`/idea/${data.id}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
      setSubmitting(false);
    }
  };

  if (!loading && !user) {
    return (
      <main className="main">
        <div className="auth-prompt">
          <h1>Sign in to share your idea</h1>
          <p>Join the community of world-changers.</p>
          <Link href="/login" className="btn btn-accent">
            Sign in
          </Link>
        </div>
      </main>
    );
  }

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

          <button type="submit" className="btn btn-accent btn-lg" disabled={submitting}>
            {submitting ? 'Publishing...' : 'Publish Idea'}
          </button>
        </form>
      </div>
    </main>
  );
}
