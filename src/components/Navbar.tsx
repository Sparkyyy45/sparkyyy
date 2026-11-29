'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import SparkyyyMascot from './SparkyyyMascot';
import { csrfHeaders } from '@/lib/csrf-client';

const navLinks = [
  { label: 'Features', href: '#features' },
  { label: 'How it works', href: '#how' },
  { label: 'Report', href: '#report' },
  { label: 'Pricing', href: '#pricing' },
  { label: 'FAQ', href: '#faq' },
];

export default function Navbar() {
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userName, setUserName] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    let active = true;

    async function checkSession() {
      try {
        const res = await fetch('/api/auth/me', {
          credentials: 'same-origin',
          cache: 'no-store',
        });
        if (!res.ok || !active) return;
        const data = await res.json();
        if (data?.authenticated && data?.user?.name && active) {
          setUserName(String(data.user.name).split(' ')[0]);
        } else if (active) {
          setUserName(null);
        }
      } catch {
        // ignore network errors on static preview
      }
    }

    checkSession();
    return () => {
      active = false;
    };
  }, []);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: await csrfHeaders(),
        credentials: 'same-origin',
      });
      localStorage.removeItem('sparkyyy_profile');
      setUserName(null);
      setMobileOpen(false);
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <header
      className={`sticky top-0 z-50 w-full transition-all duration-300 ${
        scrolled || mobileOpen
          ? 'bg-[#fafaf8]/90 backdrop-blur-xl border-b border-[#1111110a]'
          : 'bg-transparent'
      }`}
    >
      <div className="max-w-[1280px] mx-auto h-[72px] sm:h-[84px] px-4 sm:px-5 md:px-10 flex items-center justify-between gap-2 sm:gap-4">
        {/* Left: Mascot + Brand Wordmark */}
        <Link href="/" className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <SparkyyyMascot size={30} animate={false} />
          <span className="font-brand text-[20px] sm:text-[23px] font-extrabold tracking-[-0.04em] leading-none text-[#111111]">
            sparkyyy
          </span>
        </Link>

        {/* Center: Taffy #f1f1f1 floating nav capsule */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#f1f1f1]/90 backdrop-blur-md border border-[#1111110a] shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]"
        >
          {navLinks.map(({ label, href }) => (
            <a
              key={label}
              href={href}
              className="px-4 py-1.5 rounded-full text-[13.5px] font-medium text-[#4b5563] hover:text-[#111111] hover:bg-white transition-all whitespace-nowrap"
            >
              {label}
            </a>
          ))}
        </nav>

        {/* Right: Auth state + Taffy dark pill CTA + mobile menu toggle */}
        <div className="flex items-center gap-2.5 shrink-0">
          {userName ? (
            <>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="hidden sm:inline-flex px-3.5 py-2 text-[13.5px] font-medium text-[#6f6f6f] hover:text-[#111111] transition-colors whitespace-nowrap cursor-pointer"
              >
                {loggingOut ? 'Signing out...' : 'Sign out'}
              </button>
              <Link
                href="/dashboard"
                className="btn-taffy-dark !px-3.5 sm:!px-5 !py-2 sm:!py-2.5 !text-[12.5px] sm:!text-[13.5px] max-w-[155px] sm:max-w-none truncate"
              >
                Dashboard · {userName}
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="hidden sm:inline-flex px-3.5 py-2 text-[13.5px] font-medium text-[#6f6f6f] hover:text-[#111111] transition-colors whitespace-nowrap"
              >
                Sign in
              </Link>
              <Link
                href="/signup"
                className="btn-taffy-dark !px-5 !py-2.5 !text-[13.5px]"
              >
                Start practicing
              </Link>
            </>
          )}
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="lg:hidden w-10 h-10 rounded-full bg-[#f1f1f1] border border-[#11111110] flex items-center justify-center text-[#111111] cursor-pointer"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Drawer */}
      {mobileOpen && (
        <div className="lg:hidden px-5 pb-5 pt-2 bg-[#fafaf8]/95 backdrop-blur-xl border-b border-[#1111110d]">
          <div className="flex flex-col gap-1.5">
            {navLinks.map(({ label, href }) => (
              <a
                key={label}
                href={href}
                onClick={() => setMobileOpen(false)}
                className="px-4 py-2.5 rounded-2xl text-[15px] font-medium text-[#111111] hover:bg-[#f1f1f1]"
              >
                {label}
              </a>
            ))}
            {userName ? (
              <button
                type="button"
                onClick={handleLogout}
                className="text-left px-4 py-2.5 rounded-2xl text-[15px] font-medium text-[#6f6f6f] hover:bg-[#f1f1f1] cursor-pointer"
              >
                Sign out
              </button>
            ) : (
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="px-4 py-2.5 rounded-2xl text-[15px] font-medium text-[#6f6f6f] hover:bg-[#f1f1f1]"
              >
                Sign in
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
