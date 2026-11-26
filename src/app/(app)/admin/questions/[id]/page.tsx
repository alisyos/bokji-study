import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { count, eq } from 'drizzle-orm';
import { deleteQuestion, setQuestionActive } from '@/app/actions/admin';
import { ActionButton } from '@/components/admin/ConfirmButton';
import { QuestionForm } from '@/components/admin/QuestionForm';
import { Badge, Heading, LinkBtn } from '@/components/ui';
import { getDb, schema } from '@/db';
import { getKeyTopics } from '@/lib/queries';

export const metadata: Metadata = { title: '문제 수정' };

export default async function EditQuestion({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  const id = decodeURIComponent((await params).id);
  const { created } = await searchParams;
  const db = await getDb();
  const [[q], topics, [stats]] = await Promise.all([
    db.select().from(schema.questions).where(eq(schema.questions.id, id)),
    getKeyTopics(),
    db.select({ n: count() }).from(schema.userRecords).where(eq(schema.userRecords.questionId, id)),
  ]);
  if (!q) notFound();
  return (
    <>
      <Heading title="문제 수정" text={`${q.id} · 이 문제를 푼 사용자 ${stats.n}명`} />
      {created && <p className="form-ok" style={{ marginBottom: 14 }}>새 문제를 추가했습니다.</p>}
      <section className="panel" style={{ marginBottom: 17 }}>
        <div className="page-actions" style={{ marginTop: 0 }}>
          <span className="inline-form">
            상태 {q.active ? <Badge tone="good">사용 중</Badge> : <Badge tone="bad">삭제됨(학습 화면에 숨김)</Badge>}
          </span>
          <span className="inline-form">
            {q.active && <LinkBtn href={'/quiz/' + encodeURIComponent(q.id)}>학습 화면에서 보기</LinkBtn>}
            {q.active ? (
              <ActionButton action={setQuestionActive.bind(null, q.id, false)} confirm="이 문제를 삭제(비활성화)할까요? 나중에 복구할 수 있습니다." className="btn outline">
                삭제(비활성화)
              </ActionButton>
            ) : (
              <ActionButton action={setQuestionActive.bind(null, q.id, true)} className="btn soft">
                복구
              </ActionButton>
            )}
            <ActionButton
              action={deleteQuestion.bind(null, q.id)}
              confirm={`${q.id} 문제를 영구 삭제할까요?\n모든 사용자의 이 문제 풀이 기록·메모도 함께 지워지며 되돌릴 수 없습니다.`}
              className="btn danger"
              redirectTo="/admin/questions"
            >
              영구 삭제
            </ActionButton>
          </span>
        </div>
      </section>
      <QuestionForm
        initial={{
          id: q.id,
          type: q.type,
          subject: q.subject,
          year: q.year,
          period: q.period,
          number: q.number,
          topic: q.topic ?? '',
          prompt: q.prompt,
          options: q.options,
          answers: q.answers,
          explain: q.explain ?? '',
          concept: q.concept ?? '',
          media: q.media,
          visualRequired: q.visualRequired,
          sortOrder: q.sortOrder,
        }}
        topics={topics.map((t) => t.topic)}
      />
    </>
  );
}
