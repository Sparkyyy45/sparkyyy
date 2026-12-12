import Link from 'next/link';
import type { Metadata } from 'next';
import SparkyyyMascot from '@/components/SparkyyyMascot';

export const metadata: Metadata = {
  title: 'Terms of Service — sparkyyy',
  description: 'Terms of service for using the sparkyyy speaking studio.',
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#fcfcfb] text-[#000000]">
      <header className="border-b border-[#eceae4] bg-[#fcfcfb]/92 backdrop-blur-xl">
        <div className="max-w-[860px] mx-auto h-[70px] px-5 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <SparkyyyMascot size={28} animate={false} />
            <span className="font-brand text-[20px] font-extrabold tracking-[-0.04em] text-[#000000]">
              sparkyyy
            </span>
          </Link>
          <Link href="/dashboard" className="pill-taffy px-4 py-2 text-[13px] font-medium text-[#000000]">
            Open studio
          </Link>
        </div>
      </header>

      <main id="main-content" className="max-w-[780px] mx-auto px-5 py-12 space-y-8">
        <div className="space-y-2">
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-white border border-[#e6e4df] text-[12px] font-medium text-[#1082fe]">
            Legal
          </span>
          <h1 className="font-serif-display text-[36px] sm:text-[44px] leading-[1.08] text-[#000000]">
            Terms of Service
          </h1>
          <p className="text-[14px] text-[#4d5763]">Last updated: November 2026</p>
        </div>

        <section className="surface-dualite p-6 sm:p-8 space-y-6 text-[14.5px] leading-relaxed text-[#374151]">
          <div>
            <h2 className="text-[17px] font-semibold text-[#000000] mb-1.5">
              1. Acceptable Use
            </h2>
            <p>
              sparkyyy is a public speaking, interview, and communication practice studio. You agree not to abuse rate limits, attempt automated scraping, probe infrastructure, or upload unlawful or harmful content.
            </p>
          </div>

          <div>
            <h2 className="text-[17px] font-semibold text-[#000000] mb-1.5">
              2. AI Coaching &amp; Personal API Keys
            </h2>
            <p>
              AI feedback, relevance scores, and follow-up probes are coaching aids rather than professional legal, medical, or hiring guarantees. When supplying a personal Groq API key (BYOK), API usage and quotas are governed by your Groq account terms.
            </p>
          </div>

          <div>
            <h2 className="text-[17px] font-semibold text-[#000000] mb-1.5">
              3. Availability
            </h2>
            <p>
              We work to keep third-party dictionary, media cover, and speech inference integrations responsive, but external API availability may vary.
            </p>
          </div>

          <div className="pt-3 border-t border-[#eceae4] flex flex-wrap items-center justify-between gap-3 text-[13px] text-[#4d5763]">
            <span>Contact: hello@sparkyyy.app</span>
            <Link href="/privacy" className="text-[#1082fe] font-medium hover:underline">
              Read Privacy Policy →
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
