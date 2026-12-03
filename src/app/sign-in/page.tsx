// src/app/sign-in/page.tsx — Real profile sign-in and registration matching the landing page UI
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, Lock, UserCheck } from 'lucide-react';

type AuthMode = 'login' | 'register';

export default function SignInPage() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [role, setRole] = useState('Finance Lead');
  const [email, setEmail] = useState('omkar@dettore.ai');
  const [password, setPassword] = useState('');
  const [nextPath, setNextPath] = useState('/dashboard');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const nextParam = params.get('next');
    if (nextParam && nextParam.startsWith('/')) {
      setNextPath(nextParam);
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload =
        mode === 'login'
          ? { email, password }
          : { name, email, password, role };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };

      if (!res.ok) {
        setError(data.error || 'Authentication failed.');
        setSubmitting(false);
        return;
      }

      router.push(nextPath);
      router.refresh();
    } catch {
      setError('Network error while authenticating.');
      setSubmitting(false);
    }
  };

  const fillOmkarCredentials = () => {
    setMode('login');
    setEmail('omkar@dettore.ai');
    setPassword('Omkar@2026');
    setError(null);
  };

  return (
    <div className="min-h-screen bg-[#0b0d14] text-[#eef0f5] flex flex-col">
      <header className="h-16 border-b border-[rgba(238,240,245,0.08)] px-4 sm:px-8 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 text-[#eef0f5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b] rounded-md"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="text-[#f59e0b]">
            <rect x="3" y="4" width="18" height="16" rx="3" stroke="currentColor" strokeWidth="1.5" />
            <path d="M7 15L10.5 11.5L13.5 14L17 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="text-[17px] font-medium tracking-[-0.01em]">Dettore</span>
        </Link>

        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-[#a3a9b8] hover:text-[#eef0f5] transition-colors"
        >
          <ArrowLeft size={15} strokeWidth={1.5} aria-hidden="true" />
          Back to landing
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md space-y-6">
          <div className="space-y-2">
            <p className="font-mono text-xs text-[#f59e0b]">Workspace access</p>
            <h1 className="text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-[#eef0f5]">
              {mode === 'login' ? 'Sign in to Dettore' : 'Create your profile'}
            </h1>
            <p className="text-sm text-[#a3a9b8]">
              Signed-in sessions use HttpOnly HMAC cookies and salted scrypt credentials.
            </p>
          </div>

          <div className="rounded-2xl border border-[rgba(238,240,245,0.08)] bg-[#11141c] p-6 space-y-5">
            {/* Mode Switcher */}
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#0b0d14] p-1 border border-[rgba(238,240,245,0.08)]">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`h-9 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  mode === 'login' ? 'bg-[#1a1e28] text-[#eef0f5]' : 'text-[#7a8296] hover:text-[#eef0f5]'
                }`}
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setEmail('');
                  setPassword('');
                  setError(null);
                }}
                className={`h-9 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  mode === 'register' ? 'bg-[#1a1e28] text-[#eef0f5]' : 'text-[#7a8296] hover:text-[#eef0f5]'
                }`}
              >
                Create profile
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-[#e5484d]/30 bg-[#e5484d]/10 px-3.5 py-2.5 text-xs text-[#e5484d]"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <>
                  <div className="space-y-1.5">
                    <label htmlFor="auth-name" className="text-xs text-[#a3a9b8] block">
                      Full name
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Omkar"
                      className="input-field"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="auth-role" className="text-xs text-[#a3a9b8] block">
                      Role
                    </label>
                    <input
                      id="auth-role"
                      type="text"
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      placeholder="Founder & CFO"
                      className="input-field"
                    />
                  </div>
                </>
              )}

              <div className="space-y-1.5">
                <label htmlFor="auth-email" className="text-xs text-[#a3a9b8] block">
                  Work email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="omkar@dettore.ai"
                  className="input-field"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="auth-password" className="text-xs text-[#a3a9b8] block">
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="input-field"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-lg bg-[#f59e0b] text-sm font-medium text-[#0b0d14] hover:bg-[#fbbf24] disabled:opacity-50 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b]"
              >
                <Lock size={15} strokeWidth={1.5} aria-hidden="true" />
                {submitting
                  ? 'Signing in…'
                  : mode === 'login'
                    ? 'Sign in to workspace'
                    : 'Create profile and continue'}
                <ArrowRight size={15} strokeWidth={1.5} aria-hidden="true" />
              </button>
            </form>

            {/* Seeded Omkar Profile Helper */}
            <div className="rounded-xl border border-[rgba(238,240,245,0.08)] bg-[#0b0d14] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 text-[#eef0f5] font-medium">
                  <UserCheck size={14} strokeWidth={1.5} className="text-[#4cc38a]" aria-hidden="true" />
                  Profile: Omkar
                </span>
                <span className="font-mono text-[#7a8296]">usr_omkar</span>
              </div>
              <p className="font-mono text-xs text-[#a3a9b8]">
                omkar@dettore.ai · Omkar@2026
              </p>
              <button
                type="button"
                onClick={fillOmkarCredentials}
                className="w-full h-9 rounded-md border border-[rgba(238,240,245,0.08)] bg-[#1a1e28] text-xs font-medium text-[#eef0f5] hover:bg-[#232837] transition-colors cursor-pointer"
              >
                Use Omkar profile credentials
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
