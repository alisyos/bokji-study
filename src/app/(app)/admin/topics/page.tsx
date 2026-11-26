import type { Metadata } from 'next';
import { asc, count, eq } from 'drizzle-orm';
import { TopicForm } from '@/components/admin/TopicForm';
import { Heading } from '@/components/ui';
import { getDb, schema } from '@/db';

export const metadata: Metadata = { title: '핵심 주제 관리' };

export default async function AdminTopics() {
  const db = await getDb();
  const k = schema.keyTopics;
  const q = schema.questions;
  const rows = await db
    .select({ topic: k.topic, subject: k.subject, summary: k.summary, aliases: k.aliases, sortOrder: k.sortOrder, n: count(q.id) })
    .from(k)
    .leftJoin(q, eq(q.topic, k.topic))
    .groupBy(k.topic)
    .orderBy(asc(k.sortOrder), asc(k.topic));
  const next = (rows.at(-1)?.sortOrder ?? 0) + 10;
  return (
    <>
      <Heading
        title="핵심 주제 관리"
        text="복습 체크리스트와 대시보드의 ‘집중 학습 주제’(앞의 6개)에 표시됩니다. 별칭은 문제 은행 검색에 쓰입니다."
      />
      <section className="panel">
        <div className="panel-title">
          <h2>새 주제 추가</h2>
        </div>
        <TopicForm initial={{ topic: '', subject: 0, summary: '', aliases: '', sortOrder: next }} />
      </section>
      {rows.map((t) => (
        <section className="panel spaced" key={t.topic}>
          <div className="panel-title">
            <h2>{t.topic}</h2>
            <span className="quiet">연결된 문제 {t.n}개</span>
          </div>
          <TopicForm initial={t} />
        </section>
      ))}
    </>
  );
}
