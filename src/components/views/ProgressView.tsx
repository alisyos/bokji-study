'use client';

import { useRouter } from 'next/navigation';
import { subjects, years } from '@/lib/constants';
import { filtersToQuery, fmt, metrics, perc, studySubjects } from '@/lib/study';
import { Bar, Heading, Metrics } from '../ui';
import { useStudy } from '../StudyProvider';

export function ProgressView() {
  const { qa, data } = useStudy();
  const router = useRouter();
  const m = metrics(data, qa);
  return (
    <>
      <Heading title="학습 진도" text="풀이 수는 중복 없이 집계하고, 정답률은 각 문항의 최근 결과를 기준으로 표시합니다." />
      <section className="metrics">
        <Metrics
          items={[
            ['풀이 완료', fmt(m.tried), ' / ' + fmt(m.total) + '문항', 'book'],
            ['전체 진도', perc(m.tried, m.total) + '%', '', 'chart'],
            ['최근 정답률', m.accuracy === null ? '—' : m.accuracy + '%', '', 'focus'],
            ['미해결 오답', m.wrong, '문항', 'notes'],
          ]}
        />
      </section>
      <section className="panel">
        <div className="panel-title">
          <h2>과목별 학습 현황</h2>
        </div>
        {studySubjects(qa, data).map((x) => (
          <button className="subject-row" type="button" key={x.sub} onClick={() => router.push(filtersToQuery({ subject: String(x.sub) }))}>
            <span>
              <strong>{subjects[x.sub]}</strong>
              <br />
              <small className="quiet">
                {x.tried} / {x.total} 풀이 · 오답 {x.wrong}
              </small>
            </span>
            <Bar pct={perc(x.tried, x.total)} />
            <span>{x.accuracy === null ? '미풀이' : x.accuracy + '%'}</span>
          </button>
        ))}
      </section>
      <section className="panel spaced">
        <div className="panel-title">
          <h2>회차별 기출 진도</h2>
        </div>
        {years.map((y) => {
          const x = metrics(
            data,
            qa.filter((q) => q.year === y),
          );
          return (
            <button className="subject-row" type="button" key={y} onClick={() => router.push(filtersToQuery({ year: String(y), type: 'past' }))}>
              <strong>
                {y}년 제{y - 2002}회
              </strong>
              <Bar pct={perc(x.tried, x.total)} />
              <span>
                {x.tried} / {x.total}
              </span>
            </button>
          );
        })}
      </section>
    </>
  );
}
