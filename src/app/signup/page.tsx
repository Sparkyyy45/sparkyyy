import React from 'react';
import type { Metadata } from 'next';
import AuthExperience from '@/components/AuthExperience';

export const metadata: Metadata = {
  title: 'Sign up — sparkyyy',
  description: 'Create your sparkyyy account and calibrate your personal AI speaking coach.',
};

export default function SignupPage() {
  return <AuthExperience initialMode="signup" />;
}
