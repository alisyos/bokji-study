import 'server-only';
import { redirect } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { auth } from '@/auth';
import { getDb, schema } from '@/db';

export type CurrentUser = { id: string; email: string; name: string; role: 'user' | 'admin' };

/** 세션의 사용자를 DB에서 다시 확인한다(삭제·권한 변경을 즉시 반영). */
export async function currentUser(): Promise<CurrentUser | null> {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return null;
  const db = await getDb();
  const [u] = await db
    .select({ id: schema.users.id, email: schema.users.email, name: schema.users.name, role: schema.users.role })
    .from(schema.users)
    .where(eq(schema.users.id, id));
  return u ?? null;
}

/** 페이지용: 로그인하지 않았으면 로그인 화면으로 보낸다. */
export async function requirePageUser(): Promise<CurrentUser> {
  const u = await currentUser();
  if (!u) redirect('/login?expired=1');
  return u;
}

/** 페이지용: 관리자가 아니면 대시보드로 보낸다. */
export async function requirePageAdmin(): Promise<CurrentUser> {
  const u = await requirePageUser();
  if (u.role !== 'admin') redirect('/');
  return u;
}

/** 서버 액션용 */
export async function requireUser(): Promise<CurrentUser> {
  const u = await currentUser();
  if (!u) throw new Error('로그인이 필요합니다.');
  return u;
}

export async function requireAdmin(): Promise<CurrentUser> {
  const u = await requireUser();
  if (u.role !== 'admin') throw new Error('관리자 권한이 필요합니다.');
  return u;
}
