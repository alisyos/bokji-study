import type { Metadata } from 'next';
import { WrongView } from '@/components/views/WrongView';

export const metadata: Metadata = { title: '오답노트' };

export default function Page() {
  return <WrongView />;
}
