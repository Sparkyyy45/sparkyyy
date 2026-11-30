import type { Metadata, Viewport } from 'next';
import { Bricolage_Grotesque, DM_Sans, Instrument_Serif } from 'next/font/google';
import './globals.css';

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-body',
});

const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-display',
});

const instrumentSerif = Instrument_Serif({
  subsets: ['latin'],
  weight: ['400'],
  style: ['normal', 'italic'],
  variable: '--font-instrument-serif',
});

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://sparkyyy.app').replace(/\/$/, '');

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#fafaf8',
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'sparkyyy — Stop Blanking Out When the Mic Turns On',
  description:
    'Train unprompted speaking on camera with sparkyyy. Calm live cues, 6-pillar confidence reports, vocabulary upgrades, and personalized drills for ₹249/month.',
  openGraph: {
    type: 'website',
    siteName: 'sparkyyy',
    title: 'sparkyyy — Stop Blanking Out When the Mic Turns On',
    description:
      'Train unprompted speaking on camera with sparkyyy. Calm live cues, 6-pillar confidence reports, vocabulary upgrades, and personalized drills for ₹249/month.',
    url: SITE_URL,
  },
  twitter: {
    card: 'summary_large_image',
    title: 'sparkyyy — Stop Blanking Out When the Mic Turns On',
    description:
      'Train unprompted speaking on camera with sparkyyy. Calm live cues, 6-pillar confidence reports, and personalized speaking drills.',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${dmSans.variable} ${bricolage.variable} ${instrumentSerif.variable}`}
    >
      <body className="bg-[#fafaf8] text-[#111111] antialiased">
        <a
          href="#main-content"
          className="sr-only focus-visible:not-sr-only focus-visible:fixed focus-visible:top-3 focus-visible:left-3 focus-visible:z-[100] focus-visible:rounded-full focus-visible:bg-[#111111] focus-visible:px-4 focus-visible:py-2 focus-visible:text-[13px] focus-visible:font-medium focus-visible:text-white focus-visible:shadow-lg"
        >
          Skip to main content
        </a>
        <noscript>
          <div className="bg-[#fef2f2] border-b border-[#fecaca] px-4 py-3 text-center text-[13px] text-[#b91c1c]">
            sparkyyy requires JavaScript to run camera tracking, microphone recording, and real-time AI speaking feedback. Please enable JavaScript in your browser settings.
          </div>
        </noscript>
        {children}
      </body>
    </html>
  );
}
