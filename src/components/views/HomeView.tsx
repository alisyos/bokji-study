'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { subjects } from '@/lib/constants';
import { filtersToQuery, fmt, metrics, perc, repeatTopics, studySubjects } from '@/lib/study';
import { Icon } from '../Icon';
import { Bar, Btn, Empty, Heading, LinkBtn, Metrics } from '../ui';
import { useStudy } from '../StudyProvider';
import { TopicRows } from './common';

export function HomeView() {
  const { qa, data, topics, byId, resume } = useStudy();
  const router = useRouter();
  const m = metrics(data, qa);
  const repeats = repeatTopics(qa, data).filter((x) => x.pending);
  const done = topics.filter((t) => data.checked[t.topic]).length;
  const focus = data.last && byId.has(data.last) ? '마지막 문제 이어 풀기' : '맞춤 예상문제 시작';
  return (
    <>
      <Heading title="학습 대시보드" text="기출을 풀고, 헷갈리는 개념을 한 번 더 확인하세요." />
      <section className="hero">
        <div className="hero-content">
          <span className="hero-label">사회복지사 1급 · 2022~2026</span>
          <h2>시험 준비, 오늘의 한 문제부터</h2>
          <p>5개년 기출과 자주 헷갈리는 주제로 학습을 시작하세요.</p>
          <Btn style="soft" icon="play" onClick={resume}>
            {focus}
          </Btn>{' '}
          <LinkBtn href="/bank">문제 은행</LinkBtn>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="orbit" />
          <div className="orbit second" />
          <div className="paper back" />
          <div className="paper">
            <Icon name="check" />
            <i />
            <i />
            <i />
          </div>
          <span className="spark">✦</span>
          <span className="spark alt">✧</span>
        </div>
      </section>
      <section className="metrics" aria-label="학습 요약">
        <Metrics
          items={[
            ['풀이 완료', fmt(m.tried), ' / ' + fmt(m.total) + '문항', 'book'],
            ['최근 정답률', m.accuracy === null ? '—' : m.accuracy + '%', '', 'focus'],
            ['미해결 오답', m.wrong, '문항', 'notes'],
            ['복습 체크', done, ' / ' + topics.length + '개', 'check'],
          ]}
        />
      </section>
      <div className="columns">
        <section className="panel">
          <div className="panel-title">
            <h2>과목별 진도</h2>
            <Link className="txt-button" href="/progress">
              상세 보기
            </Link>
          </div>
          {studySubjects(qa, data).map((x) => (
            <button className="subject-row" type="button" key={x.sub} onClick={() => router.push(filtersToQuery({ subject: String(x.sub) }))}>
              <strong>{subjects[x.sub]}</strong>
              <Bar pct={perc(x.tried, x.total)} />
              <span>
                {x.tried} / {x.total}
              </span>
            </button>
          ))}
        </section>
        <div>
          <section className="panel">
            <div className="panel-title">
              <h2>집중 학습 주제</h2>
              <Link className="txt-button" href="/checks">
                전체 보기
              </Link>
            </div>
            <div className="topic-list">
              {topics.slice(0, 6).map((t) => (
                <button className="topic-link" type="button" key={t.topic} onClick={() => router.push(filtersToQuery({ text: t.topic }))}>
                  <span>{t.topic}</span>
                  <small>문제 보기</small>
                </button>
              ))}
            </div>
          </section>
          <section className="panel spaced">
            <div className="panel-title">
              <h2>반복 오답</h2>
              <Link className="txt-button" href="/wrong">
                오답노트
              </Link>
            </div>
            {repeats.length ? <TopicRows rows={repeats.slice(0, 4)} back="/" /> : <Empty>같은 개념에서 오답이 두 번 쌓이면 여기에 표시됩니다.</Empty>}
          </section>
        </div>
      </div>
    </>
  );
}
