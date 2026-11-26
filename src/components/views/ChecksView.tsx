'use client';

import { subjects } from '@/lib/constants';
import { practiceTopic } from '@/lib/study';
import { Btn, Heading } from '../ui';
import { useStudy } from '../StudyProvider';

export function ChecksView() {
  const { topics, data, qa, setChecked, start } = useStudy();
  return (
    <>
      <Heading title="복습 체크리스트" text="개념을 말로 설명할 수 있으면 체크하고 연결된 문제로 한 번 더 확인하세요." />
      <section className="panel">
        <div className="panel-title">
          <h2>핵심 개념</h2>
          <span className="quiet">
            {topics.filter((t) => data.checked[t.topic]).length} / {topics.length} 완료
          </span>
        </div>
        <div className="check-list">
          {topics.map((t) => (
            <div className="check-row" key={t.topic}>
              <input
                type="checkbox"
                aria-label={t.topic + ' 복습 완료'}
                checked={Boolean(data.checked[t.topic])}
                onChange={(e) => setChecked(t.topic, e.target.checked)}
              />
              <span>
                <strong>{t.topic}</strong>
                <span className="quiet">
                  {subjects[t.subject]} · {t.summary}
                </span>
              </span>
              <Btn onClick={() => start(practiceTopic(qa, data, t.topic), '/checks')}>연습</Btn>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
