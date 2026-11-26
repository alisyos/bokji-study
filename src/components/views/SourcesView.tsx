'use client';

import { useRouter } from 'next/navigation';
import { qnet, years } from '@/lib/constants';
import { filtersToQuery } from '@/lib/study';
import { Btn, Heading } from '../ui';
import { useStudy } from '../StudyProvider';

export function SourcesView() {
  const { qa } = useStudy();
  const router = useRouter();
  return (
    <>
      <Heading title="기출 자료실" text="한국산업인력공단 Q-Net의 공식 문제지와 최종정답을 회차별로 확인하세요." />
      <section className="panel">
        <div className="panel-title">
          <h2>2022~2026년 공식 자료</h2>
        </div>
        <p className="quiet">한국산업인력공단 · 공공누리 제1유형(출처 표시) · 회차별 A형 기준</p>
        <div className="source-list spaced">
          {years.map((y) => (
            <article className="source-row" key={y}>
              <div>
                <strong>
                  {y}년 · 제{y - 2002}회
                </strong>
                <p className="quiet">사이트 수록 {qa.filter((q) => q.type === 'past' && q.year === y).length}문항</p>
              </div>
              <div className="actions">
                <Btn style="soft" onClick={() => router.push(filtersToQuery({ year: String(y), type: 'past' }))}>
                  사이트에서 풀기
                </Btn>
                <a className="btn outline" target="_blank" rel="noopener" href={qnet(y)}>
                  공식 문제지
                </a>
                <a className="btn outline" target="_blank" rel="noopener" href={qnet(y, true)}>
                  최종정답
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>
      <section className="panel spaced">
        <div className="panel-title">
          <h2>핵심 개념 출처</h2>
        </div>
        <div className="topic-list">
          <a href="https://www.iasw.or.kr/board/notice.php?category=&code=notice&idx=17434&ptype=view" target="_blank" rel="noopener">
            사회복지사 윤리강령 제5차 개정 공포
          </a>
          <a href="https://www.mohw.go.kr/menu.es?mid=a10708040100" target="_blank" rel="noopener">
            보건복지부 복지전달체계 개편
          </a>
          <a href="https://www.law.go.kr/법령/사회보장기본법" target="_blank" rel="noopener">
            국가법령정보센터 사회보장기본법
          </a>
        </div>
      </section>
    </>
  );
}
