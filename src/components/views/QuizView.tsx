'use client';

import { useEffect, useRef, useState } from 'react';
import { getAttempts } from '@/app/actions/study';
import { cbtReference, official, qnet } from '@/lib/constants';
import { isCorrect } from '@/lib/study';
import type { Attempt, Question, QuizSession, Rec } from '@/lib/types';
import { Btn, Heading, LinkBtn } from '../ui';
import { useStudy } from '../StudyProvider';
import { QuestionMeta } from './common';

const letters = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧'];

export function QuizView({ id }: { id: string }) {
  const { byId, quiz, data, grade, goNext, toggleSaved } = useStudy();
  const q = byId.get(id);
  const [selected, setSelected] = useState<number | null>(null);
  const [graded, setGraded] = useState(false);
  const feedback = useRef<HTMLDivElement>(null);
  const firstChoice = useRef<HTMLButtonElement>(null);
  const [showLog, setShowLog] = useState(false);

  useEffect(() => {
    if (graded) feedback.current?.focus();
  }, [graded]);

  if (!q) {
    return (
      <>
        <Heading title="문제를 찾을 수 없습니다" text="문제 은행에서 다른 문제를 선택하세요." />
        <LinkBtn href="/bank">문제 은행</LinkBtn>
      </>
    );
  }

  // 현재 풀이 세션에 이 문제가 없으면(주소로 바로 들어온 경우) 한 문제짜리 풀이로 본다.
  const session: QuizSession = quiz && quiz.ids[quiz.index] === id ? quiz : { ids: [id], index: 0, back: '/bank' };
  const correct = selected !== null && isCorrect(q, selected);
  const saved = data.saved[q.id];
  const record = data.records[q.id];
  // Q-Net 공식 자료가 있는 회차의 기출만 외부 링크를 보여 준다.
  const isOfficial = q.type === 'past' && q.year !== null && q.year in official;
  const negative = /옳지|적절하지|해당하지|않는|틀린/.test(q.prompt.split('\n')[0]);
  const explanation =
    q.explain ||
    (!q.answers.length
      ? '공식 채점에서 어느 선택지를 골라도 정답으로 인정됩니다.'
      : negative
        ? '이 문항은 조건에 맞지 않는 설명을 고르는 유형입니다. 공식 정답에 표시된 선택지가 문항의 조건에서 벗어납니다.'
        : 'Q-Net 최종정답에서 이 선택지를 문항의 조건에 맞는 답으로 확정했습니다.');

  const onGrade = () => {
    if (graded || selected === null) return;
    grade(q, selected);
    setGraded(true);
  };
  const retry = () => {
    setGraded(false);
    setSelected(null);
    setTimeout(() => firstChoice.current?.focus());
  };

  return (
    <div className="quiz">
      <div className="page-actions" style={{ margin: '0 0 12px' }}>
        <LinkBtn href={session.back}>목록으로</LinkBtn>
        <span className="quiet">
          현재 풀이 {session.index + 1} / {session.ids.length}
        </span>
      </div>
      <article className="panel">
        <div className="q-meta">
          <QuestionMeta q={q} />
        </div>
        <h1>{q.prompt}</h1>
        {q.media.length > 0 && (
          <details className="official-visual" open={q.visualRequired}>
            <summary>시험지 원본 이미지 보기</summary>
            {q.media.map((src) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={src} loading="lazy" src={src} alt="기출문제의 도표 또는 수식. 자세한 내용은 Q-Net 원문을 확인하세요." />
            ))}
          </details>
        )}
        <div className="choices" aria-label="선택지">
          {q.options.map((txt, i) => {
            const isSel = selected === i;
            const tone = graded ? (q.answers.includes(i) ? 'correct' : isSel && !correct ? 'wrong' : '') : '';
            return (
              <button
                key={i}
                ref={i === 0 ? firstChoice : undefined}
                type="button"
                className={'choice ' + tone}
                aria-pressed={isSel}
                disabled={graded}
                onClick={() => setSelected(i)}
              >
                <span className="letter">{i + 1}</span>
                <span>{txt}</span>
              </button>
            );
          })}
        </div>
        {graded && selected !== null && (
          <div className={'feedback ' + (correct ? '' : 'wrong')} ref={feedback} tabIndex={-1}>
            <h2>{q.answers.length ? (correct ? '정답입니다' : '오답입니다') : '전원 정답 처리'}</h2>
            <p>
              <strong>정답</strong>{' '}
              {q.answers.length
                ? q.answers.map((i) => letters[i] + ' ' + q.options[i]).join(' / ')
                : 'Q-Net에서 전원 정답 처리한 문항입니다.'}
            </p>
            {!correct && (
              <p>
                <strong>내 선택</strong> {letters[selected] + ' ' + q.options[selected]}
              </p>
            )}
            <p>
              <strong>{q.explain ? '해설' : '채점 근거'}</strong> {explanation}
            </p>
            {q.concept && (
              <p className="concept">
                <strong>핵심 개념</strong> {q.concept}
              </p>
            )}
            {isOfficial ? (
              <p className="concept">
                <a href={cbtReference(q)} target="_blank" rel="noopener">
                  선택지별 상세 해설
                </a>{' '}
                <span className="quiet">CBTNow · 외부 AI 해설</span>
              </p>
            ) : null}
            {!correct && <p className="quiet">오답노트에 저장했습니다.</p>}
          </div>
        )}
        {isOfficial && q.year ? (
          <p className="quiet spaced">
            출처: 한국산업인력공단 Q-Net · 공공누리 제1유형 · A형 ·{' '}
            <a href={qnet(q.year)} target="_blank" rel="noopener">
              공식 문제지
            </a>{' '}
            ·{' '}
            <a href={qnet(q.year, true)} target="_blank" rel="noopener">
              공식 최종정답
            </a>
          </p>
        ) : null}
        <div className="page-actions">
          <div>
            <Btn style={saved ? 'soft' : 'outline'} icon="bookmark" onClick={() => toggleSaved(q.id)}>
              {saved ? '저장 해제' : '문제 저장'}
            </Btn>
            {record && (
              <>
                {' '}
                <Btn style={showLog ? 'soft' : 'outline'} icon="notes" onClick={() => setShowLog((v) => !v)} expanded={showLog}>
                  {showLog ? '이전 답변 닫기' : '이전 답변 보기'}
                </Btn>
              </>
            )}
          </div>
          <div>
            {graded ? (
              <>
                <Btn onClick={retry}>다시 풀기</Btn>{' '}
                {session.index + 1 < session.ids.length ? (
                  <Btn style="solid" onClick={() => goNext(session)}>
                    다음 문제
                  </Btn>
                ) : (
                  <LinkBtn href={session.back} style="solid">
                    풀이 마치기
                  </LinkBtn>
                )}
              </>
            ) : (
              <Btn style="solid" onClick={onGrade} disabled={selected === null}>
                정답 확인
              </Btn>
            )}
          </div>
        </div>
        {showLog && record && <AttemptLog q={q} record={record} />}
      </article>
    </div>
  );
}

const timeFmt = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium', timeStyle: 'short' });

/** 이 문제에서 내가 이전에 고른 답. 풀이 횟수(record.attempts)가 바뀌면 다시 불러온다. */
function AttemptLog({ q, record }: { q: Question; record: Rec }) {
  const [state, setState] = useState<{ key: string; rows: Attempt[] | null; error: boolean }>({ key: '', rows: null, error: false });
  const key = q.id + ':' + record.attempts;

  useEffect(() => {
    let alive = true;
    getAttempts(q.id)
      .then((rows) => alive && setState({ key, rows, error: false }))
      .catch(() => alive && setState({ key, rows: null, error: true }));
    return () => {
      alive = false;
    };
  }, [q.id, key]);

  const ready = state.key === key;
  const rows = ready ? state.rows : null;
  const missing = rows ? Math.max(0, record.attempts - rows.length) : 0;

  return (
    <section className="attempt-log" aria-label="이전 답변 기록" aria-busy={!ready}>
      <h2>이전 답변 · 총 {record.attempts}회 풀이</h2>
      {!ready ? (
        <p className="quiet">불러오는 중…</p>
      ) : state.error ? (
        <p className="form-error">기록을 불러오지 못했습니다. 잠시 후 다시 시도하세요.</p>
      ) : (
        <>
          {rows && rows.length > 0 && (
            <ol>
              {rows.map((a, i) => (
                <li key={a.time + ':' + i} className={a.ok ? 'ok' : 'bad'}>
                  <span className="quiet">{timeFmt.format(a.time)}</span>
                  <span>
                    {letters[a.selected] ?? a.selected + 1} {q.options[a.selected] ?? '(삭제된 선택지)'}
                  </span>
                  <strong>{a.ok ? '정답' : '오답'}</strong>
                </li>
              ))}
            </ol>
          )}
          {missing > 0 && <p className="quiet">이 기능이 생기기 전에 푼 {missing}회는 고른 답이 기록되지 않았습니다.</p>}
        </>
      )}
    </section>
  );
}
