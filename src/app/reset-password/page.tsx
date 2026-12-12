import { Suspense } from 'react';
import type { Metadata } from 'next';
import ResetPasswordForm from '@/components/ResetPasswordForm';
import { PixlDotMatrixLoader } from '@/components/ui/PixlControls';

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
        <div className="min-h-screen haze-hero flex items-center justify-center px-5">
          <div className="surface-dualite px-6 py-5 text-[#4d5763]">
            <PixlDotMatrixLoader label="Loading recovery form..." />
          </div>
        </div>
      }
    >
      <ResetPasswordLoader searchParams={searchParams} />
    </Suspense>
  );
}
