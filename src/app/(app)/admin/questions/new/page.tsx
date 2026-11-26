import type { Metadata } from 'next';
import { QuestionForm, emptyQuestion } from '@/components/admin/QuestionForm';
import { Heading } from '@/components/ui';
import { getKeyTopics } from '@/lib/queries';

export const metadata: Metadata = { title: '새 문제 추가' };

export default async function NewQuestion() {
  const topics = await getKeyTopics();
  return (
    <>
      <Heading title="새 문제 추가" text="예상문제는 m-번호, 기출문제는 p-연도-교시-번호 형식의 ID가 자동으로 붙습니다." />
      <QuestionForm initial={emptyQuestion} topics={topics.map((t) => t.topic)} />
    </>
  );
}
