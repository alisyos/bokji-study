import type { Metadata } from 'next';
import { ProgressView } from '@/components/views/ProgressView';

export const metadata: Metadata = { title: '학습 진도' };

export default function Page() {
  return <ProgressView />;
}
