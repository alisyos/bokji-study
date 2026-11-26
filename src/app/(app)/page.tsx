import type { Metadata } from 'next';
import { HomeView } from '@/components/views/HomeView';

export const metadata: Metadata = { title: '대시보드' };

export default function Page() {
  return <HomeView />;
}
