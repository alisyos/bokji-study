import type { Metadata } from 'next';
import { QuizView } from '@/components/views/QuizView';

export const metadata: Metadata = { title: '문제 풀이' };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const decoded = decodeURIComponent(id);
  return <QuizView key={decoded} id={decoded} />;
}
