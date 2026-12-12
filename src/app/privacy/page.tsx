import Link from 'next/link';
import type { Metadata } from 'next';
import SparkyyyMascot from '@/components/SparkyyyMascot';

export const metadata: Metadata = {
  title: 'Privacy Policy — sparkyyy',
  description: 'How sparkyyy handles local video telemetry, Groq audio processing, and encrypted API keys.',
};

export default function PrivacyPage() {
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
            Trust &amp; Privacy
          </p>
          <h1 className="text-[32px] sm:text-[38px] font-semibold tracking-[-0.03em] text-[#111111]">
            Privacy Policy
          </h1>
          <p className="text-[14px] text-[#6f6f6f]">Last updated: November 2026</p>
        </div>

        <section className="card-taffy bg-white p-6 sm:p-8 space-y-5 text-[14.5px] leading-relaxed text-[#374151]">
          <div>
            <h2 className="text-[17px] font-semibold text-[#111111] mb-1.5">
              1. Camera &amp; Vision Telemetry Stay 100% On Your Device
            </h2>
            <p>
              When you turn on camera tracking, facial landmark and eye-contact scoring run locally inside your browser using WebAssembly (MediaPipe). Raw camera video is <strong>never recorded, uploaded, or stored</strong> on Sparkyyy servers.
            </p>
          </div>

          <div>
            <h2 className="text-[17px] font-semibold text-[#111111] mb-1.5">
              2. Voice Audio &amp; AI Speech Analysis
            </h2>
            <p>
              When you complete a drill or use voice features, your recorded audio clip and spoken transcript are forwarded server-side to Groq APIs (Whisper transcription, GPT OSS evaluation, and Orpheus voice synthesis) strictly to generate your immediate coaching report. Sparkyyy does not archive your audio recordings after analysis completes.
            </p>
          </div>

          <div>
            <h2 className="text-[17px] font-semibold text-[#111111] mb-1.5">
              3. Personal Groq API Keys (BYOK)
            </h2>
            <p>
              If you enter your own Groq API key, it is validated once and stored locally inside your browser (and optionally mirrored to an AES-256-GCM encrypted HttpOnly session cookie when server session secrets are enabled). It is transmitted over HTTPS only when you request transcription or AI coaching, never stored in Sparkyyy&apos;s database, and never shared with third parties.
            </p>
          </div>

          <div>
            <h2 className="text-[17px] font-semibold text-[#111111] mb-1.5">
              4. Account Preferences &amp; Saved Practice Data
            </h2>
            <p>
              When Appwrite authentication is active, your selected tracks, saved vocabulary words, bookmarked recommendations, and recent drill scores (without audio files) sync to your account preferences. You can sign out or clear your saved key at any time.
            </p>
          </div>

          <div className="pt-2 border-t border-[#11111108] flex flex-wrap items-center justify-between gap-3 text-[13px] text-[#6f6f6f]">
            <span>Questions? Email hello@sparkyyy.app</span>
            <Link href="/terms" className="text-[#2563eb] font-medium hover:underline">
              Read Terms of Service →
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
