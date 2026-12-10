'use client';

import { useMemo, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { subjects, years } from '@/lib/constants';
import { filtersFromQuery, filtersToQuery, fmt, matched, shuffled, type BankFilters } from '@/lib/study';
import { Icon } from '../Icon';
import { Btn, Empty, Heading } from '../ui';
import { useStudy } from '../StudyProvider';
import { QuestionRow } from './common';

const PER_PAGE = 18;

export function BankView() {
  const { qa, data, topics, start } = useStudy();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const urlFilters = filtersFromQuery(new URLSearchParams(params.toString()));
  // 검색어는 입력 즉시 반영하고 URL은 뒤따라 갱신한다.
  const [text, setText] = useState(urlFilters.text);
  const filters: BankFilters = { ...urlFilters, text };
  const results = useRef<HTMLDivElement>(null);

  const matches = useMemo(() => matched(qa, data, topics, filters), [qa, data, topics, filters.text, filters.type, filters.subject, filters.year, filters.status]); // eslint-disable-line react-hooks/exhaustive-deps
  const pagesCount = Math.max(1, Math.ceil(matches.length / PER_PAGE));
  const page = Math.min(filters.page, pagesCount - 1);
  const startAt = page * PER_PAGE;
  const current = filtersToQuery({ ...filters, page });

  const update = (patch: Partial<BankFilters>) => {
    const next = { ...filters, page: 0, ...patch };
    if (patch.year && patch.year !== 'all' && next.type === 'practice') next.type = 'all';
    if (patch.type === 'practice') next.year = 'all';
    router.replace(filtersToQuery(next), { scroll: false });
  };
  const flip = (delta: number) => {
    router.replace(filtersToQuery({ ...filters, page: page + delta }), { scroll: false });
    results.current?.scrollIntoView({ block: 'start' });
  };
  const reset = () => {
    setText('');
    router.replace(pathname, { scroll: false });
  };

  return (
    <>
      <Heading title="문제 은행" text="연도와 과목을 고르거나 개념을 검색해 필요한 문제만 풀어 보세요." />
      <div className="toolbar">
        <label className="search">
          <Icon name="search" />
          <input
            type="search"
            aria-label="문제와 개념 검색"
            placeholder="개념·문제 검색 (예: 윤리강령)"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              router.replace(filtersToQuery({ ...filters, text: e.target.value, page: 0 }), { scroll: false });
            }}
          />
        </label>
        <select aria-label="과목" value={filters.subject} onChange={(e) => update({ subject: e.target.value })}>
          <option value="all">전체 과목</option>
          {subjects.map((s, i) => (
            <option key={i} value={i}>
              {s}
            </option>
          ))}
        </select>
        <select aria-label="연도" value={filters.year} onChange={(e) => update({ year: e.target.value })}>
          <option value="all">전체 연도</option>
          {years.map((y) => (
            <option key={y} value={y}>
              {y}년
            </option>
          ))}
        </select>
        <select aria-label="학습 상태" value={filters.status} onChange={(e) => update({ status: e.target.value })}>
          {[
            ['all', '전체 상태'],
            ['new', '미풀이'],
            ['wrong', '미해결 오답'],
            ['correct', '정답'],
            ['saved', '저장한 문제'],
          ].map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </div>
      <div className="chips" aria-label="문제 유형">
        {[
          ['all', '전체 문제'],
          ['past', '확인된 기출'],
          ['practice', '예상문제'],
        ].map(([key, label]) => (
          <button
            key={key}
            className={'chip ' + (filters.type === key ? 'active' : '')}
            type="button"
            aria-pressed={filters.type === key}
            onClick={() => update({ type: key })}
          >
            {label}
          </button>
        ))}
        <Btn onClick={reset}>
          필터 초기화
        </Btn>
      </div>
      <div ref={results}>
        <div className="page-actions">
          <p className="quiet" aria-live="polite">
            검색 결과 <strong>{fmt(matches.length)}</strong>문항
          </p>
          <div>
            <Btn icon="shuffle" disabled={!matches.length} onClick={() => start(shuffled(matches), current)}>
              랜덤으로 풀기
            </Btn>{' '}
            <Btn style="solid" icon="play" disabled={!matches.length} onClick={() => start(matches, current)}>
              검색 결과 풀기
            </Btn>
          </div>
        </div>
        {matches.length ? (
          <div className="question-list">
            {matches.slice(startAt, startAt + PER_PAGE).map((q, i) => (
              <QuestionRow key={q.id} q={q} onOpen={() => start(matches.slice(startAt + i), current)} />
            ))}
          </div>
        ) : (
          <Empty>조건에 맞는 문제가 없습니다. 연도나 검색어를 바꿔 보세요.</Empty>
        )}
        {pagesCount > 1 && (
          <div className="page-actions">
            <Btn onClick={() => flip(-1)} disabled={!page}>
              이전 페이지
            </Btn>
            <span className="quiet">
              {page + 1} / {pagesCount} 페이지
            </span>
            <Btn onClick={() => flip(1)} disabled={page >= pagesCount - 1}>
              다음 페이지
            </Btn>
          </div>
        )}
      </div>
    </>
  );
}
