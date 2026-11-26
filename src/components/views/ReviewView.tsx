'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { subjects } from '@/lib/constants';
import { filtersToQuery, practiceTopic, recentWrong, repeatTopics, studySubjects } from '@/lib/study';
import { Badge, Btn, Empty, Heading, LinkBtn } from '../ui';
import { useStudy } from '../StudyProvider';
import { TopicRows } from './common';

export function ReviewView() {
  const { qa, data, topics, start } = useStudy();
  const router = useRouter();
  const repeats = repeatTopics(qa, data).filter((x) => x.pending);
  const ranked = studySubjects(qa, data).sort(
    (a, b) => Number(b.wrong > 0) - Number(a.wrong > 0) || (a.accuracy ?? 101) - (b.accuracy ?? 101) || b.wrong - a.wrong,
  );
  const pending = topics.filter((t) => !data.checked[t.topic]);
  const priority = recentWrong(qa, data).sort((a, b) => data.records[b.id].miss - data.records[a.id].miss || data.records[b.id].time - data.records[a.id].time);
  const reviewSubject = (sub: number) => {
    const hasWrong = qa.some((q) => q.subject === sub && data.records[q.id] && !data.records[q.id].ok);
    router.push(filtersToQuery({ subject: String(sub), status: hasWrong ? 'wrong' : 'new' }));
  };
  return (
    <>
      <Heading title="시험 직전 복습" text="아직 해결하지 못한 오답, 과목별 정답률, 체크리스트를 보고 복습 순서를 정하세요." />
      <div className="columns">
        <section className="panel">
          <div className="panel-title">
            <h2>과목별 취약 영역</h2>
          </div>
          <p className="quiet">미해결 오답이 있는 과목을 먼저 표시하고, 최근 정답률이 낮은 과목부터 보여 줍니다.</p>
          {ranked.map((s) => (
            <button className="subject-row" type="button" key={s.sub} onClick={() => reviewSubject(s.sub)}>
              <span>
                <strong>{subjects[s.sub]}</strong>
                <br />
                <small className="quiet">{s.tried ? s.tried + '문항 풀이 · 오답 ' + s.wrong : '아직 풀이 기록 없음'}</small>
              </span>
              {s.wrong ? <Badge tone="bad">우선 복습</Badge> : s.tried ? <Badge tone="good">풀이 기록 있음</Badge> : <Badge tone="base">진단 필요</Badge>}
              <span>{s.tried ? s.accuracy + '%' : '—'}</span>
            </button>
          ))}
        </section>
        <section className="panel">
          <div className="panel-title">
            <h2>복습 우선순위</h2>
          </div>
          {repeats.length ? <TopicRows rows={repeats} back="/review" /> : <Empty>반복 오답이 생기면 이곳에 우선 표시됩니다.</Empty>}
          <div className="spaced">
            {priority.length ? (
              <Btn style="solid" icon="refresh" onClick={() => start(priority, '/review')}>
                미해결 오답 다시 풀기
              </Btn>
            ) : (
              <LinkBtn href="/bank" style="soft">
                취약 과목 진단하기
              </LinkBtn>
            )}
          </div>
          <div className="panel-title spaced">
            <h2>남은 복습 체크</h2>
            <Link className="txt-button" href="/checks">
              체크리스트
            </Link>
          </div>
          {pending.length ? (
            <div className="topic-list">
              {pending.map((t) => (
                <button className="topic-link" type="button" key={t.topic} onClick={() => start(practiceTopic(qa, data, t.topic), '/review')}>
                  <span>{t.topic}</span>
                  <small>연습</small>
                </button>
              ))}
            </div>
          ) : (
            <Empty>핵심 개념 체크를 모두 마쳤습니다.</Empty>
          )}
        </section>
      </div>
    </>
  );
}
