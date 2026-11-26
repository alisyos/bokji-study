import type { Metadata } from 'next';
import { ChecksView } from '@/components/views/ChecksView';

export const metadata: Metadata = { title: '복습 체크리스트' };

export default function Page() {
  return <ChecksView />;
}
