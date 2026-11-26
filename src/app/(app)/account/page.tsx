import type { Metadata } from 'next';
import { Heading } from '@/components/ui';
import { requirePageUser } from '@/lib/session';
import { PasswordForm } from './PasswordForm';

export const metadata: Metadata = { title: '내 계정' };

export default async function AccountPage() {
  const user = await requirePageUser();
  return (
    <>
      <Heading title="내 계정" text="계정 정보를 확인하고 비밀번호를 변경합니다." />
      <div className="columns">
        <section className="panel">
          <div className="panel-title">
            <h2>비밀번호 변경</h2>
          </div>
          <PasswordForm />
        </section>
        <section className="panel">
          <div className="panel-title">
            <h2>계정 정보</h2>
          </div>
          <p>
            <strong>{user.name || '이름 없음'}</strong>
          </p>
          <p className="quiet">{user.email}</p>
          <p className="quiet">권한: {user.role === 'admin' ? '관리자' : '일반 사용자'}</p>
          <p className="quiet spaced">이름이나 이메일 변경이 필요하면 관리자에게 요청하세요.</p>
        </section>
      </div>
    </>
  );
}
