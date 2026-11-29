import type { Metadata } from 'next';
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

export const metadata: Metadata = {
  title: 'sparkyyy — Stop Blanking Out When the Mic Turns On',
  description:
    'Train unprompted speaking on camera with sparkyyy. Calm live cues, 6-pillar confidence reports, vocabulary upgrades, and personalized drills for ₹249/month.',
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
      <body className="bg-[#fafaf8] text-[#111111] antialiased">{children}</body>
    </html>
  );
}
