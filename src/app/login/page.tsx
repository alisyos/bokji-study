import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Icon } from '@/components/Icon';
import { currentUser } from '@/lib/session';
import { LoginForm } from './LoginForm';

export const metadata: Metadata = { title: '로그인' };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ callbackUrl?: string; expired?: string }> }) {
  const params = await searchParams;
  if (await currentUser()) redirect('/');
  let next = '/';
  try {
    // proxy가 붙여 준 callbackUrl(절대 주소)에서 경로만 사용한다.
    if (params.callbackUrl) {
      const u = new URL(params.callbackUrl, 'http://local');
      next = u.pathname + u.search;
    }
  } catch {
    next = '/';
  }
  return (
    <div className="login-wrap">
      <section className="login-card">
        <div className="brand">
          <span className="brand-mark">
            <Icon name="book" />
          </span>
          <span>
            <strong>복지사 1급</strong>
            <small>스터디룸</small>
          </span>
        </div>
        <h1>로그인</h1>
        <p className="quiet" style={{ marginBottom: 20 }}>
          관리자에게 받은 계정으로 로그인하세요. 학습 기록은 계정에 저장되어 어느 기기에서나 이어집니다.
        </p>
        {params.expired && <p className="form-error" style={{ marginBottom: 12 }}>로그인 정보가 만료되었습니다. 다시 로그인하세요.</p>}
        <LoginForm next={next} />
      </section>
    </div>
  );
}
