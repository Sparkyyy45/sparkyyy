import React from 'react';
import type { Metadata } from 'next';
import AuthExperience from '@/components/AuthExperience';

export const metadata: Metadata = {
  title: 'Log in — sparkyyy',
  description: 'Sign in to your sparkyyy speaking studio to continue your drills and vocabulary bank.',
};

export default function LoginPage() {
  return <AuthExperience initialMode="login" />;
}
