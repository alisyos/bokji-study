import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: { default: '복지사 1급 스터디', template: '%s · 복지사 1급 스터디' },
  description: '사회복지사 1급 5개년 기출과 예상문제, 오답노트와 시험 직전 복습',
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
