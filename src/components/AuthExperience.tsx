'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, ArrowRight, CheckCircle2 } from 'lucide-react';
import SparkyyyMascot from './SparkyyyMascot';
import { csrfHeaders } from '@/lib/csrf-client';

const OAUTH_ERROR_LABELS: Record<string, string> = {
  oauth_failed: 'Google sign-in was cancelled or could not complete. Please try again.',
  oauth_missing_params: 'Google sign-in returned incomplete credentials. Please try again.',
};

export default function AuthExperience({
  initialMode = 'login',
}: {
  initialMode?: 'login' | 'signup';
}) {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const code = new URLSearchParams(window.location.search).get('error');
    const msg = code ? OAUTH_ERROR_LABELS[code] : '';
    if (!msg) return;
    queueMicrotask(() => setErrorMsg(msg));
  }, []);

  async function handleGoogleAuth() {
    setErrorMsg('');
    try {
      const res = await fetch(`/api/auth/oauth?mode=${mode}`, {
        credentials: 'same-origin',
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        setErrorMsg(data.error || 'Google sign-in could not start.');
        return;
      }
      if (data.url) {
        window.location.href = data.url;
      }
    } catch {
      setErrorMsg('Google sign-in could not start.');
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (mode === 'forgot') {
      if (!email.includes('@')) {
        setErrorMsg('Please enter a valid email address.');
        return;
      }
      setLoading(true);
      try {
        const res = await fetch('/api/auth/forgot-password', {
          method: 'POST',
          headers: await csrfHeaders({ 'Content-Type': 'application/json' }),
          credentials: 'same-origin',
          body: JSON.stringify({ email: email.trim() }),
        });
        const data = await res.json();
        if (!res.ok) {
          setErrorMsg(data.error || 'Could not send reset link. Please try again.');
          return;
        }
        setSuccessMsg(
          data.message ||
            'If an account exists for that email, a password reset link has been sent.'
        );
      } catch {
        setErrorMsg('Could not reach the server. Please try again.');
      } finally {
        setLoading(false);
      }
      return;
    }

    if (mode === 'signup' && name.trim().length < 2) {
      setErrorMsg('Please enter your name so sparkyyy knows who it is coaching.');
      return;
    }
    if (!email.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setErrorMsg('Password must be at least 8 characters.');
      return;
    }

    setLoading(true);

    try {
      const endpoint = mode === 'signup' ? '/api/auth/signup' : '/api/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: await csrfHeaders({ 'Content-Type': 'application/json' }),
        credentials: 'same-origin',
        body: JSON.stringify(
          mode === 'signup'
            ? { name: name.trim(), email: email.trim(), password }
            : { email: email.trim(), password }
        ),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Something went wrong — please try again.');
        return;
      }

      const displayName =
        data.user?.name || name.trim() || email.split('@')[0] || 'Speaker';
      const remoteOnboardingDone: boolean | undefined =
        typeof data.user?.onboardingCompleted === 'boolean'
          ? data.user.onboardingCompleted
          : undefined;

      const existingRaw = localStorage.getItem('sparkyyy_profile');
      const parsedExisting = existingRaw ? JSON.parse(existingRaw) : {};
      const sameLocalUser =
        mode !== 'signup' &&
        typeof parsedExisting?.email === 'string' &&
        parsedExisting.email.toLowerCase() === email.trim().toLowerCase();
      const existing = sameLocalUser ? parsedExisting : {};

      const onboardingDone =
        remoteOnboardingDone !== undefined
          ? remoteOnboardingDone
          : Boolean(existing?.onboardingCompleted);

      localStorage.setItem(
        'sparkyyy_profile',
        JSON.stringify({
          ...existing,
          name: displayName,
          email: email.trim(),
          level: existing.level || 1,
          onboardingCompleted: onboardingDone,
        })
      );

      if (mode === 'signup') {
        setSuccessMsg('Account ready — setting up your personal coaching...');
        setTimeout(() => router.push('/onboarding'), 450);
      } else {
        setSuccessMsg('Welcome back! Opening your dashboard...');
        setTimeout(() => router.push(onboardingDone ? '/dashboard' : '/onboarding'), 450);
      }
    } catch {
      setErrorMsg('Something went wrong — please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen haze-hero text-[#000000] flex flex-col">
      {/* Top Bar */}
      <header className="max-w-[1120px] w-full mx-auto px-5 md:px-10 h-[78px] flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <SparkyyyMascot size={32} animate={false} />
          <span className="font-brand text-[22px] font-extrabold tracking-[-0.04em] text-[#000000]">
            sparkyyy
          </span>
        </Link>

        <div className="flex items-center gap-3 text-[13.5px]">
          <span className="hidden sm:inline text-[#4d5763]">
            {mode === 'login' ? 'New to sparkyyy?' : 'Already have an account?'}
          </span>
          <button
            type="button"
            onClick={() => {
              setMode(mode === 'login' ? 'signup' : 'login');
              setErrorMsg('');
              setSuccessMsg('');
            }}
            className="pill-taffy px-4 py-2 text-[13.5px] font-medium text-[#000000] cursor-pointer"
          >
            {mode === 'login' ? 'Sign up' : 'Log in'}
          </button>
        </div>
      </header>

      {/* Main Centered Auth Card */}
      <main id="main-content" className="flex-1 flex items-center justify-center px-5 py-8 md:py-12">
        <div className="w-full max-w-[440px]">
          <div className="surface-dualite pixl-modal-enter p-7 sm:p-9 md:p-10">
            {/* Header */}
            <div className="flex flex-col items-center text-center mb-7">
              <SparkyyyMascot size={60} mood={mode === 'forgot' ? 'breathe' : 'wave'} />
              <h1 className="font-serif-display mt-3 text-[34px] sm:text-[38px] leading-[1.08] text-[#000000]">
                {mode === 'login' ? (
                  <>
                    Welcome <span className="italic text-[#1082fe]">back</span>
                  </>
                ) : mode === 'forgot' ? (
                  <>
                    Reset your <span className="italic text-[#1082fe]">password</span>
                  </>
                ) : (
                  <>
                    Create your{' '}
                    <span className="italic text-[#1082fe]">account</span>
                  </>
                )}
              </h1>
              <p className="text-[14px] text-[#4d5763] mt-1.5">
                {mode === 'login'
                  ? 'Pick up your speaking drills right where you left off.'
                  : mode === 'forgot'
                  ? 'Enter your account email and we will send a recovery link.'
                  : 'Quick signup first — then we calibrate your coach.'}
              </p>
            </div>

            {mode !== 'forgot' && (
              <>
                {/* Google OAuth Button */}
                <button
                  type="button"
                  onClick={handleGoogleAuth}
                  className="pill-taffy w-full py-3 px-4 justify-center gap-2.5 text-[14px] font-medium text-[#000000] cursor-pointer"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.7-2.4 3.5v2.9h3.9c2.3-2.1 3.5-5.2 3.5-8.6z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-2.9c-1.1.7-2.5 1.2-4.1 1.2-3.2 0-5.9-2.1-6.9-5H1.1v3.1C3.1 21.4 7.2 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.1 14.4c-.2-.7-.4-1.5-.4-2.4s.2-1.7.4-2.4V6.5H1.1C.4 8.1 0 10 0 12s.4 3.9 1.1 5.5l4-3.1z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4C17.9 1.2 15.2 0 12 0 7.2 0 3.1 2.6 1.1 6.5l4 3.1c1-2.9 3.7-4.8 6.9-4.8z"
                    />
                  </svg>
                  <span>Continue with Google</span>
                </button>

                <div className="relative flex items-center justify-center my-5">
                  <div className="border-t border-[#eceae4] w-full" />
                  <span className="px-3 text-[12px] text-[#7c8490] whitespace-nowrap">
                    or with email
                  </span>
                  <div className="border-t border-[#eceae4] w-full" />
                </div>
              </>
            )}

            {/* Email / Password Form */}
            <form key={mode} onSubmit={handleSubmit} className="space-y-4 pixl-fade-slide" noValidate>
              {mode === 'signup' && (
                <div>
                  <label htmlFor="auth-name" className="block text-[12px] font-medium text-[#4d5763] mb-1.5">
                    Full name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    autoComplete="name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Aarav Sharma"
                    className="w-full rounded-[12px] bg-[#fcfcfb] border border-[#e8e6e1] px-4 py-3 text-[14.5px] text-[#000000] placeholder:text-[#7c8490] focus-visible:outline-none focus-visible:bg-white focus-visible:border-[#1082fe] focus-visible:ring-2 focus-visible:ring-[#1082fe]/20 transition-all"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-[12px] font-medium text-[#4d5763] mb-1.5">
                  Email address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@domain.com"
                  className="w-full rounded-[12px] bg-[#fcfcfb] border border-[#e8e6e1] px-4 py-3 text-[14.5px] text-[#000000] placeholder:text-[#7c8490] focus-visible:outline-none focus-visible:bg-white focus-visible:border-[#1082fe] focus-visible:ring-2 focus-visible:ring-[#1082fe]/20 transition-all"
                />
              </div>

              {mode !== 'forgot' && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="auth-password" className="block text-[12px] font-medium text-[#4d5763]">
                      Password
                    </label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => {
                          setMode('forgot');
                          setErrorMsg('');
                          setSuccessMsg('');
                        }}
                        className="text-[12px] font-medium text-[#1082fe] hover:text-[#096fe0] transition-colors cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={mode === 'signup' ? 'At least 8 characters' : 'Your password'}
                      className="w-full rounded-[12px] bg-[#fcfcfb] border border-[#e8e6e1] pl-4 pr-11 py-3 text-[14.5px] text-[#000000] placeholder:text-[#7c8490] focus-visible:outline-none focus-visible:bg-white focus-visible:border-[#1082fe] focus-visible:ring-2 focus-visible:ring-[#1082fe]/20 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#4d5763] hover:text-[#000000] hover:bg-[#f3f2ee] transition-colors cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              )}

              {errorMsg && (
                <div className="rounded-[12px] bg-[#fef2f2] border border-[#fecaca] px-3.5 py-2.5 text-[13px] text-[#b91c1c]">
                  {errorMsg}
                </div>
              )}

              {successMsg && (
                <div className="rounded-[12px] bg-[#eff6ff] border border-[#bfdbfe] px-3.5 py-2.5 text-[13px] text-[#1082fe] font-medium flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{successMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="btn-brilliant-primary w-full !py-3.5 mt-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span>
                  {loading
                    ? 'Please wait...'
                    : mode === 'login'
                    ? 'Log in'
                    : mode === 'forgot'
                    ? 'Send recovery link'
                    : 'Create account & personalize'}
                </span>
                {!loading && <ArrowRight className="w-4 h-4" />}
              </button>

              {mode === 'forgot' && (
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setErrorMsg('');
                    setSuccessMsg('');
                  }}
                  className="w-full text-center text-[13px] font-medium text-[#4d5763] hover:text-[#000000] transition-colors pt-1 cursor-pointer"
                >
                  Back to log in
                </button>
              )}
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
