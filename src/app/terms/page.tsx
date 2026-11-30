import Link from 'next/link';
import type { Metadata } from 'next';
import SparkyyyMascot from '@/components/SparkyyyMascot';

export const metadata: Metadata = {
  title: 'Terms of Service — sparkyyy',
  description: 'Terms of service for using the sparkyyy speaking studio.',
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#fafaf8] text-[#111111]">
      <header className="border-b border-[#1111110b] bg-[#fafaf8]/92 backdrop-blur-xl">
        <div className="max-w-[860px] mx-auto h-[70px] px-5 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <SparkyyyMascot size={28} animate={false} />
            <span className="font-brand text-[20px] font-extrabold tracking-[-0.04em] text-[#111111]">
              sparkyyy
            </span>
          </Link>
          <Link href="/dashboard" className="pill-taffy px-4 py-1.5 text-[13px] font-medium text-[#111111]">
            Open studio
          </Link>
        </div>
      </header>

      <main id="main-content" className="max-w-[780px] mx-auto px-5 py-12 space-y-8">
        <div className="space-y-2">
          <p className="text-[12px] font-semibold uppercase tracking-wider text-[#2563eb]">
            Legal
          </p>
          <h1 className="text-[32px] sm:text-[38px] font-semibold tracking-[-0.03em] text-[#111111]">
            Terms of Service
          </h1>
          <p className="text-[14px] text-[#6f6f6f]">Last updated: November 2026</p>
        </div>

        <section className="card-taffy bg-white p-6 sm:p-8 space-y-5 text-[14.5px] leading-relaxed text-[#374151]">
          <div>
            <h2 className="text-[17px] font-semibold text-[#111111] mb-1.5">
              1. Acceptable Use
            </h2>
            <p>
              sparkyyy is a public speaking, interview, and communication practice studio. You agree not to abuse rate limits, attempt automated scraping, probe infrastructure, or upload unlawful or harmful content.
            </p>
          </div>

          <div>
            <h2 className="text-[17px] font-semibold text-[#111111] mb-1.5">
              2. AI Coaching &amp; Personal API Keys
            </h2>
            <p>
              AI feedback, relevance scores, and follow-up probes are coaching aids rather than professional legal, medical, or hiring guarantees. When supplying a personal Groq API key (BYOK), API usage and quotas are governed by your Groq account terms.
            </p>
          </div>

          <div>
            <h2 className="text-[17px] font-semibold text-[#111111] mb-1.5">
              3. Availability
            </h2>
            <p>
              We work to keep third-party dictionary, media cover, and speech inference integrations responsive, but external API availability may vary.
            </p>
          </div>

          <div className="pt-2 border-t border-[#11111108] flex flex-wrap items-center justify-between gap-3 text-[13px] text-[#6f6f6f]">
            <span>Contact: hello@sparkyyy.app</span>
            <Link href="/privacy" className="text-[#2563eb] font-medium hover:underline">
              Read Privacy Policy →
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
