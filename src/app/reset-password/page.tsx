import { Suspense } from 'react';
import type { Metadata } from 'next';
import ResetPasswordForm from '@/components/ResetPasswordForm';

export const metadata: Metadata = {
  title: 'Reset Password — sparkyyy',
  description: 'Choose a new password for your sparkyyy speaking studio account.',
  robots: { index: false, follow: false },
};

async function ResetPasswordLoader({
  searchParams,
}: {
  searchParams: Promise<{ userId?: string; secret?: string }>;
}) {
  const params = await searchParams;
  return (
    <ResetPasswordForm
      userId={typeof params.userId === 'string' ? params.userId : ''}
      secret={typeof params.secret === 'string' ? params.secret : ''}
    />
  );
}

export default function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ userId?: string; secret?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#fafaf8] flex items-center justify-center text-[14px] text-[#6f6f6f]">
          Loading recovery form...
        </div>
      }
    >
      <ResetPasswordLoader searchParams={searchParams} />
    </Suspense>
  );
}
