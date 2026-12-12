'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { RotateCcw, ArrowLeft } from 'lucide-react';
import SparkyyyMascot from '@/components/SparkyyyMascot';

export default function AppError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error('[sparkyyy] route boundary caught error:', error);
  }, [error]);

  return (
    <main
      id="main-content"
      className="min-h-screen haze-hero flex items-center justify-center px-5 py-16"
    >
      <div className="surface-dualite max-w-[520px] w-full p-8 sm:p-10 text-center space-y-6">
        <div className="flex flex-col items-center gap-3">
          <SparkyyyMascot size={56} mood="alert" />
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#fef2f2] border border-[#fecaca] text-[12px] font-medium text-[#b91c1c]">
            Session interrupted
          </span>
        </div>

        <div className="space-y-2">
          <h1 className="font-serif-display text-[34px] sm:text-[40px] leading-[1.08] text-[#000000]">
            Something <span className="italic text-[#1082fe]">paused</span> unexpectedly
          </h1>
          <p className="text-[14.5px] text-[#4d5763] leading-relaxed">
            Your saved recordings and browser key stay local. Try reloading this view or returning home.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <Link
            href="/"
            className="pill-taffy px-4 py-2.5 text-[13.5px] font-medium text-[#000000] gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#4d5763]" /> Home
          </Link>
          <button
            type="button"
            onClick={() => retry()}
            className="btn-brilliant-primary !px-5 !py-2.5 !text-[13.5px] gap-2"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Try again
          </button>
        </div>
      </div>
    </main>
  );
}
