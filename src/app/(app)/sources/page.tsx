import type { Metadata } from 'next';
import { SourcesView } from '@/components/views/SourcesView';

export const metadata: Metadata = { title: '기출 자료실' };

export default function Page() {
  return <SourcesView />;
}
