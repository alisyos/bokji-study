import type { Metadata } from 'next';
import Link from 'next/link';
import { and, asc, count, eq, ilike, or, type SQL } from 'drizzle-orm';
import { setQuestionActive } from '@/app/actions/admin';
import { ActionButton } from '@/components/admin/ConfirmButton';
import { Badge, Empty, Heading, LinkBtn } from '@/components/ui';
import { getDb, schema } from '@/db';
import { subjects } from '@/lib/constants';

export const metadata: Metadata = { title: '문제 관리' };

const PER_PAGE = 50;
type Search = { q?: string; type?: string; subject?: string; year?: string; state?: string; page?: string };

export default async function AdminQuestions({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const db = await getDb();
  const q = schema.questions;

  const where: SQL[] = [];
  if (sp.type === 'past' || sp.type === 'practice') where.push(eq(q.type, sp.type));
  if (sp.subject && sp.subject !== 'all') where.push(eq(q.subject, Number(sp.subject)));
  if (sp.year && sp.year !== 'all') where.push(eq(q.year, Number(sp.year)));
  if (sp.state === 'active') where.push(eq(q.active, true));
  if (sp.state === 'inactive') where.push(eq(q.active, false));
  if (sp.q?.trim()) {
    const needle = '%' + sp.q.trim().replace(/[%_\\]/g, (c) => '\\' + c) + '%';
    where.push(or(ilike(q.prompt, needle), ilike(q.id, needle), ilike(q.topic, needle))!);
  }
  const cond = where.length ? and(...where) : undefined;

  const [[total], rows, yearRows] = await Promise.all([
    db.select({ n: count() }).from(q).where(cond),
    db
      .select({ id: q.id, type: q.type, subject: q.subject, year: q.year, period: q.period, number: q.number, topic: q.topic, prompt: q.prompt, active: q.active })
      .from(q)
      .where(cond)
      .orderBy(asc(q.sortOrder), asc(q.id))
      .limit(PER_PAGE)
      .offset((page - 1) * PER_PAGE),
    db.selectDistinct({ year: q.year }).from(q).orderBy(asc(q.year)),
  ]);
  const years = yearRows.map((r) => r.year).filter((y): y is number => y !== null).reverse();
  const pages = Math.max(1, Math.ceil(total.n / PER_PAGE));
  const link = (p: number) => {
    const u = new URLSearchParams(Object.entries(sp).filter(([k, v]) => k !== 'page' && v) as [string, string][]);
    if (p > 1) u.set('page', String(p));
    const s = u.toString();
    return '/admin/questions' + (s ? '?' + s : '');
  };

  return (
    <>
      <Heading title="문제 관리" text="문제를 추가·수정하고, 삭제(비활성화)하거나 복구합니다. 비활성화한 문제는 학습 화면에 보이지 않습니다." />
      <form className="toolbar" action="/admin/questions">
        <label className="search">
          <input type="search" name="q" defaultValue={sp.q} placeholder="지문·ID·주제 검색" aria-label="문제 검색" />
        </label>
        <select name="type" defaultValue={sp.type ?? 'all'} aria-label="유형">
          <option value="all">전체 유형</option>
          <option value="past">기출</option>
          <option value="practice">예상문제</option>
        </select>
        <select name="subject" defaultValue={sp.subject ?? 'all'} aria-label="과목">
          <option value="all">전체 과목</option>
          {subjects.map((s, i) => (
            <option key={i} value={i}>
              {s}
            </option>
          ))}
        </select>
        <select name="year" defaultValue={sp.year ?? 'all'} aria-label="연도">
          <option value="all">전체 연도</option>
          {years.map((y) => (
            <option key={y} value={y}>
              {y}년
            </option>
          ))}
        </select>
        <select name="state" defaultValue={sp.state ?? 'all'} aria-label="상태">
          <option value="all">전체 상태</option>
          <option value="active">사용 중</option>
          <option value="inactive">삭제됨(비활성)</option>
        </select>
        <button className="btn outline" type="submit">
          검색
        </button>
        <LinkBtn href="/admin/questions/new" style="solid" icon="edit">
          새 문제 추가
        </LinkBtn>
      </form>
      <section className="panel">
        <div className="panel-title">
          <h2>문제 목록</h2>
          <span className="quiet">총 {total.n.toLocaleString('ko-KR')}문항</span>
        </div>
        {rows.length ? (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>유형·과목</th>
                  <th>지문</th>
                  <th>상태</th>
                  <th>작업</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className={r.active ? '' : 'inactive'}>
                    <td>
                      <code>{r.id}</code>
                    </td>
                    <td>
                      {r.type === 'past' ? <Badge tone="past">기출</Badge> : <Badge tone="practice">예상</Badge>}
                      <div className="quiet">{subjects[r.subject]}</div>
                      {r.year && <div className="quiet">{`${r.year}년 ${r.period}교시 ${r.number}번`}</div>}
                    </td>
                    <td className="clip">
                      <Link href={'/admin/questions/' + encodeURIComponent(r.id)}>{r.prompt.split('\n')[0].slice(0, 120)}</Link>
                      {r.topic && <div className="quiet">{r.topic}</div>}
                    </td>
                    <td>{r.active ? <Badge tone="good">사용 중</Badge> : <Badge tone="bad">삭제됨</Badge>}</td>
                    <td>
                      {r.active ? (
                        <ActionButton action={setQuestionActive.bind(null, r.id, false)} confirm={`${r.id} 문제를 삭제(비활성화)할까요? 나중에 복구할 수 있습니다.`}>
                          삭제
                        </ActionButton>
                      ) : (
                        <ActionButton action={setQuestionActive.bind(null, r.id, true)}>복구</ActionButton>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>조건에 맞는 문제가 없습니다.</Empty>
        )}
        {pages > 1 && (
          <div className="page-actions">
            {page > 1 ? <LinkBtn href={link(page - 1)}>이전 페이지</LinkBtn> : <span />}
            <span className="quiet">
              {page} / {pages} 페이지
            </span>
            {page < pages ? <LinkBtn href={link(page + 1)}>다음 페이지</LinkBtn> : <span />}
          </div>
        )}
      </section>
    </>
  );
}
