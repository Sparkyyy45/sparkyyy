import React from 'react';
import type { Metadata } from 'next';
import OnboardingFlow from '@/components/OnboardingFlow';

export const metadata: Metadata = {
  title: 'Calibrate Your Coach — sparkyyy',
  description: 'Pick your speaking tracks, confidence stage, and pain points to personalize sparkyyy.',
  robots: { index: false, follow: false },
};

export default function OnboardingPage() {
  return <OnboardingFlow />;
}
