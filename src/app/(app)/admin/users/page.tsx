import type { Metadata } from 'next';
import { asc, count, eq, sql } from 'drizzle-orm';
import { CreateUserForm, UserActions } from '@/components/admin/UserForms';
import { Badge, Heading } from '@/components/ui';
import { getDb, schema } from '@/db';
import { requirePageAdmin } from '@/lib/session';

export const metadata: Metadata = { title: '사용자 관리' };

export default async function AdminUsers() {
  const me = await requirePageAdmin();
  const db = await getDb();
  const u = schema.users;
  const r = schema.userRecords;
  const rows = await db
    .select({
      id: u.id,
      email: u.email,
      name: u.name,
      role: u.role,
      createdAt: u.createdAt,
      tried: count(r.questionId),
      correct: sql<number>`coalesce(sum(case when ${r.ok} then 1 else 0 end), 0)`.mapWith(Number),
      lastTime: sql<number | null>`max(${r.time})`.mapWith((v) => (v === null ? null : Number(v))),
    })
    .from(u)
    .leftJoin(r, eq(r.userId, u.id))
    .groupBy(u.id)
    .orderBy(asc(u.createdAt));

  const dateFmt = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium', timeZone: 'Asia/Seoul' });
  return (
    <>
      <Heading title="사용자 관리" text="공개 가입은 없습니다. 이곳에서 계정을 만들어 이메일과 초기 비밀번호를 전달하세요." />
      <div className="columns">
        <section className="panel">
          <div className="panel-title">
            <h2>사용자 목록</h2>
            <span className="quiet">{rows.length}명</span>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>사용자</th>
                  <th>학습 현황</th>
                  <th>관리</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <strong>{row.name || '(이름 없음)'}</strong> {row.role === 'admin' && <Badge tone="past">관리자</Badge>}
                      {row.id === me.id && <Badge>나</Badge>}
                      <div className="quiet">{row.email}</div>
                      <div className="quiet">가입 {dateFmt.format(row.createdAt)}</div>
                    </td>
                    <td>
                      <div>{row.tried}문항 풀이</div>
                      <div className="quiet">정답률 {row.tried ? Math.round((row.correct * 100) / row.tried) + '%' : '—'}</div>
                      <div className="quiet">최근 {row.lastTime ? dateFmt.format(new Date(row.lastTime)) : '—'}</div>
                    </td>
                    <td>
                      <UserActions user={{ id: row.id, name: row.name, email: row.email, role: row.role }} isMe={row.id === me.id} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section className="panel">
          <div className="panel-title">
            <h2>새 계정 만들기</h2>
          </div>
          <CreateUserForm />
        </section>
      </div>
    </>
  );
}
