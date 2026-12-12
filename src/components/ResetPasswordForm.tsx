'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import SparkyyyMascot from './SparkyyyMascot';
import { csrfHeaders } from '@/lib/csrf-client';

export default function ResetPasswordForm({
  userId,
  secret,
}: {
  userId: string;
  secret: string;
}) {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const hasValidParams = Boolean(userId && secret);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!hasValidParams) {
      setErrorMsg('Reset link is invalid or expired. Please request a new one.');
      return;
    }
    if (password.length < 8 || password.length > 128) {
      setErrorMsg('Password must be between 8 and 128 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: await csrfHeaders({ 'Content-Type': 'application/json' }),
        credentials: 'same-origin',
        body: JSON.stringify({ userId, secret, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not reset password. Please try again.');
        return;
      }
      setSuccessMsg(data.message || 'Password updated! Redirecting to log in...');
      setTimeout(() => {
        router.push('/login');
      }, 1200);
    } catch {
      setErrorMsg('Could not reach the server. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen haze-hero text-[#000000] flex flex-col">
      <header className="w-full px-5 sm:px-8 pt-6 pb-2">
        <div className="max-w-[1160px] mx-auto flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <SparkyyyMascot size={32} animate={false} />
            <span className="font-brand text-[21px] font-extrabold tracking-[-0.04em] text-[#000000]">
              sparkyyy
            </span>
          </Link>
          <Link
            href="/login"
            className="pill-taffy px-4 py-2 text-[13.5px] font-medium text-[#000000]"
          >
            Back to log in
          </Link>
        </div>
      </header>

      <main id="main-content" className="flex-1 flex items-center justify-center px-5 py-8 md:py-12">
        <div className="w-full max-w-[440px]">
          <div className="surface-dualite pixl-modal-enter p-7 sm:p-9 md:p-10">
            <div className="flex flex-col items-center text-center mb-7">
              <SparkyyyMascot size={60} mood="breathe" />
              <h1 className="font-serif-display mt-3 text-[34px] sm:text-[38px] leading-[1.08] text-[#000000]">
                Set a new <span className="italic text-[#1082fe]">password</span>
              </h1>
              <p className="text-[14px] text-[#4d5763] mt-1.5">
                Choose a strong password (at least 8 characters) for your account.
              </p>
            </div>

            {!hasValidParams && (
              <div className="mb-4 rounded-[12px] bg-[#fef2f2] border border-[#fecaca] px-3.5 py-2.5 text-[13px] text-[#b91c1c]">
                This reset link is missing recovery parameters. Please request a new link from the{' '}
                <Link href="/login" className="underline font-medium">
                  login page
                </Link>
                .
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <label htmlFor="reset-password" className="block text-[12px] font-medium text-[#4d5763] mb-1.5">
                  New password
                </label>
                <div className="relative">
                  <input
                    id="reset-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters"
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

              <div>
                <label htmlFor="reset-confirm" className="block text-[12px] font-medium text-[#4d5763] mb-1.5">
                  Confirm new password
                </label>
                <input
                  id="reset-confirm"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat your new password"
                  className="w-full rounded-[12px] bg-[#fcfcfb] border border-[#e8e6e1] px-4 py-3 text-[14.5px] text-[#000000] placeholder:text-[#7c8490] focus-visible:outline-none focus-visible:bg-white focus-visible:border-[#1082fe] focus-visible:ring-2 focus-visible:ring-[#1082fe]/20 transition-all"
                />
              </div>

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
                disabled={loading || !hasValidParams}
                className="btn-brilliant-primary w-full !py-3.5 mt-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span>{loading ? 'Updating password...' : 'Update password'}</span>
                {!loading && <ArrowRight className="w-4 h-4" />}
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
