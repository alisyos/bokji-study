import type { Metadata } from 'next';
import { Suspense } from 'react';
import { BankView } from '@/components/views/BankView';

export const metadata: Metadata = { title: '문제 은행' };

export default function Page() {
  return (
    <Suspense>
      <BankView />
    </Suspense>
  );
}
