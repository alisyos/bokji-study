'use client';

import { subjects } from '@/lib/constants';
import { practiceTopic, type RepeatTopic } from '@/lib/study';
import type { Question } from '@/lib/types';
import { Badge } from '../ui';
import { useStudy } from '../StudyProvider';

export function QuestionMeta({ q }: { q: Question }) {
  return (
    <>
      {q.type === 'past' ? <Badge tone="past">확인된 기출</Badge> : <Badge tone="practice">예상문제</Badge>}
      <Badge>{subjects[q.subject]}</Badge>
      {q.year ? <Badge>{q.year + '년 · ' + q.period + '교시 ' + q.number + '번'}</Badge> : null}
      {q.topic ? <Badge>{q.topic}</Badge> : null}
    </>
  );
}

export function QuestionRow({ q, onOpen, showResult = true }: { q: Question; onOpen: () => void; showResult?: boolean }) {
  const { data } = useStudy();
  const r = data.records[q.id];
  const clip = q.prompt.split('\n')[0].slice(0, 150);
  return (
    <button className="question-link" type="button" onClick={onOpen}>
      <span>
        <span className="q-meta">
          <QuestionMeta q={q} />
        </span>
        <strong>{clip}</strong>
      </span>
      <span>
        {showResult && r ? (
          <Badge tone={r.ok ? 'good' : 'bad'}>{r.ok ? '정답' : '오답'}</Badge>
        ) : data.saved[q.id] ? (
          <Badge>저장됨</Badge>
        ) : null}
      </span>
    </button>
  );
}

export function TopicRows({ rows, back }: { rows: RepeatTopic[]; back: string }) {
  const { start, qa, data } = useStudy();
  return (
    <div className="topic-list">
      {rows.map((r) => (
        <button
          className="topic-link"
          type="button"
          key={r.key}
          onClick={() => start(practiceTopic(qa, data, r.key), back)}
        >
          <span>
            {r.topic}{' '}
            <small>
              {'오답 ' + r.miss + '회' + (r.pending ? ' · 미해결 ' + r.pending + '문항' : ' · 재풀이 완료')}
            </small>
          </span>
          <small>다시 풀기</small>
        </button>
      ))}
    </div>
  );
}
