'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { pages } from '@/lib/constants';
import { Icon, type IconName } from './Icon';
import { useStudy } from './StudyProvider';

const adminPages = [
  { path: '/admin/questions', name: '문제 관리', icon: 'edit' },
  { path: '/admin/topics', name: '핵심 주제 관리', icon: 'tag' },
  { path: '/admin/users', name: '사용자 관리', icon: 'users' },
] as const;

function pathOnly(href: string) {
  return href.split('?')[0] || '/';
}

/** 현재 경로에 해당하는 메뉴 경로. 문제 풀이 화면은 풀이를 시작한 목록을 가리킨다. */
function useActivePath() {
  const pathname = usePathname();
  const { quiz } = useStudy();
  if (pathname.startsWith('/quiz/')) return pathOnly(quiz?.back ?? '/bank');
  return pathname;
}

export function Nav({ isAdmin }: { isAdmin: boolean }) {
  const active = useActivePath();
  const item = (path: string, name: string, icon: IconName, current: boolean) => (
    <Link key={path} href={path} className={'nav-item ' + (current ? 'active' : '')} aria-current={current ? 'page' : undefined}>
      <Icon name={icon} />
      {name}
    </Link>
  );
  return (
    <>
      <nav aria-label="학습 메뉴">{Object.values(pages).map((p) => item(p.path, p.name, p.icon, active === p.path))}</nav>
      {isAdmin && (
        <>
          <div className="menu-heading nav-section">관리자</div>
          <nav aria-label="관리자 메뉴">{adminPages.map((p) => item(p.path, p.name, p.icon, active.startsWith(p.path)))}</nav>
        </>
      )}
    </>
  );
}

export function Breadcrumb() {
  const pathname = usePathname();
  let section = '내 학습';
  let name: string = '대시보드';
  if (pathname.startsWith('/quiz/')) name = '문제 풀이';
  else if (pathname === '/account') name = '내 계정';
  else if (pathname.startsWith('/admin')) {
    section = '관리자';
    name = adminPages.find((p) => pathname.startsWith(p.path))?.name ?? '관리';
  } else name = Object.values(pages).find((p) => p.path === pathname)?.name ?? '대시보드';
  return (
    <span id="breadcrumb">
      {section} <b>›</b> {name}
    </span>
  );
}
