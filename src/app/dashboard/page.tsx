import type { Metadata } from 'next';
import DashboardWorkspace from '@/components/DashboardWorkspace';

export const metadata: Metadata = {
  title: 'Dashboard — sparkyyy',
  description: 'Your personalized speaking studio, vocab bank, recommendations, and calibration profile.',
};

export default function DashboardPage() {
  return <DashboardWorkspace />;
}
