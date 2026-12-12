import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import SparkyyyMascot from '@/components/SparkyyyMascot';

export default function NotFound() {
  return (
    <main
      id="main-content"
      className="min-h-screen haze-hero flex items-center justify-center px-5 py-16"
    >
      <div className="surface-dualite max-w-[520px] w-full p-8 sm:p-10 text-center space-y-6">
        <div className="flex flex-col items-center gap-3">
          <SparkyyyMascot size={56} mood="idle" />
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#fcfcfb] border border-[#e6e4df] text-[12px] font-medium tabular-nums text-[#4d5763]">
            404 · Page not found
          </span>
        </div>

        <div className="space-y-2">
          <h1 className="font-serif-display text-[36px] sm:text-[42px] leading-[1.08] text-[#000000]">
            This route went <span className="italic text-[#1082fe]">off-script</span>
          </h1>
          <p className="text-[14.5px] text-[#4d5763] leading-relaxed">
            The screen you requested moved or does not exist. Head back to the Practice Studio or home page.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <Link
            href="/"
            className="pill-taffy px-4 py-2.5 text-[13.5px] font-medium text-[#000000] gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#4d5763]" /> Home
          </Link>
          <Link
            href="/dashboard"
            className="btn-brilliant-primary !pl-5 !pr-2.5 !py-2 !text-[13.5px] gap-2.5"
          >
            <span>Open Practice Studio</span>
            <span className="w-6 h-6 rounded-full bg-white text-[#1082fe] inline-flex items-center justify-center">
              <ArrowRight className="w-3.5 h-3.5 stroke-[2.25]" />
            </span>
          </Link>
        </div>
      </div>
    </main>
  );
}
