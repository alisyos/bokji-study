'use client';

import { useState } from 'react';
import { NOTE_LIMIT } from '@/lib/constants';
import { recentWrong, repeatTopics, shuffled, wrongHistory } from '@/lib/study';
import { Btn, Empty, Heading, LinkBtn } from '../ui';
import { useStudy } from '../StudyProvider';
import { QuestionRow, TopicRows } from './common';

export function WrongView() {
  const { qa, data, start, setNote } = useStudy();
  const [filter, setFilter] = useState<'all' | 'history' | 'saved'>('all');
  const pool =
    filter === 'all' ? recentWrong(qa, data) : filter === 'history' ? wrongHistory(qa, data) : qa.filter((q) => data.saved[q.id]);
  const repeats = repeatTopics(qa, data);
  return (
    <>
      <Heading title="오답노트" text="틀린 문항은 자동으로 기록됩니다. 같은 개념을 여러 번 틀리면 반복 연습에 표시됩니다." />
      <section className="panel">
        <div className="panel-title">
          <h2>반복해서 틀린 개념</h2>
        </div>
        {repeats.length ? <TopicRows rows={repeats} back="/wrong" /> : <Empty>같은 개념에서 오답이 2회 이상 발생하면 다시 연습할 수 있습니다.</Empty>}
      </section>
      <section className="panel spaced">
        <div className="panel-title">
          <h2>문제별 기록</h2>
          <div>
            <Btn icon="shuffle" disabled={!pool.length} onClick={() => start(shuffled(pool), '/wrong')}>
              랜덤으로 풀기
            </Btn>{' '}
            <Btn style="solid" icon="refresh" disabled={!pool.length} onClick={() => start(pool, '/wrong')}>
              목록 다시 풀기
            </Btn>
          </div>
        </div>
        <div className="chips">
          {(
            [
              ['all', '미해결 오답'],
              ['history', '오답 이력'],
              ['saved', '저장한 문제'],
            ] as const
          ).map(([k, l]) => (
            <button key={k} type="button" className={'chip ' + (filter === k ? 'active' : '')} aria-pressed={filter === k} onClick={() => setFilter(k)}>
              {l}
            </button>
          ))}
        </div>
        {pool.length ? (
          <div className="notes">
            {pool.map((q) => {
              const r = data.records[q.id];
              return (
                <article key={q.id}>
                  <QuestionRow q={q} onOpen={() => start([q], '/wrong')} />
                  <div className="notes">
                    <label htmlFor={'note-' + q.id}>{(r?.miss ? '누적 오답 ' + r.miss + '회 · ' : '') + '나의 복습 메모'}</label>
                    <textarea
                      id={'note-' + q.id}
                      maxLength={NOTE_LIMIT}
                      placeholder="헷갈린 이유나 기억할 단서를 적으세요."
                      value={data.notes[q.id] ?? ''}
                      onChange={(e) => setNote(q.id, e.target.value)}
                    />
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <Empty action={<LinkBtn href="/bank">문제 풀기</LinkBtn>}>여기에 표시할 문항이 없습니다.</Empty>
        )}
      </section>
    </>
  );
}
