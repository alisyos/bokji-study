import Link from 'next/link';
import { Icon } from '@/components/Icon';
import { Breadcrumb, Nav } from '@/components/Nav';
import { StudyProvider } from '@/components/StudyProvider';
import { logout } from '@/app/actions/auth';
import { getKeyTopics, getQuestions, getUserData } from '@/lib/queries';
import { requirePageUser } from '@/lib/session';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requirePageUser();
  const [qa, topics, data] = await Promise.all([getQuestions(), getKeyTopics(), getUserData(user.id)]);
  return (
    <StudyProvider user={user} qa={qa} topics={topics} initialData={data}>
      <a className="skip" href="#main">
        본문 바로가기
      </a>
      <aside className="sidebar">
        <Link className="brand" href="/">
          <span className="brand-mark">
            <Icon name="book" />
          </span>
          <span>
            <strong>복지사 1급</strong>
            <small>스터디룸</small>
          </span>
        </Link>
        <div className="menu-heading">학습 메뉴</div>
        <Nav isAdmin={user.role === 'admin'} />
        <div className="sidebar-user">
          <div className="who">
            {user.name || user.email}
            <small>{user.email}</small>
          </div>
          <div className="row">
            <Link className="btn outline" href="/account">
              <Icon name="user" />내 계정
            </Link>
            <form action={logout}>
              <button className="btn outline" type="submit">
                <Icon name="logout" />
                로그아웃
              </button>
            </form>
          </div>
          <div className="sidebar-foot">
            <span className="status-dot" /> 계정에 학습 기록 저장
          </div>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <Breadcrumb />
          <div className="top-actions">
            <Link className="btn outline" href="/review">
              <Icon name="focus" />
              시험 직전 복습
            </Link>
          </div>
        </header>
        <main id="main" tabIndex={-1}>
          {children}
        </main>
      </div>
    </StudyProvider>
  );
}
