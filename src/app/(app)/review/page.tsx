import type { Metadata } from 'next';
import { ReviewView } from '@/components/views/ReviewView';

export const metadata: Metadata = { title: '시험 직전 복습' };

export default function Page() {
  return <ReviewView />;
}
