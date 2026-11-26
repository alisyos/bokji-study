'use client';

import { useActionState } from 'react';
import { deleteTopic, saveTopic } from '@/app/actions/admin';
import { subjects } from '@/lib/constants';
import { ActionButton } from './ConfirmButton';

type T = { topic: string; subject: number; summary: string; aliases: string; sortOrder: number };

export function TopicForm({ initial }: { initial: T }) {
  const [state, action, pending] = useActionState(saveTopic, undefined);
  const isNew = !initial.topic;
  return (
    <form className="form" action={action} key={isNew ? state?.ok : undefined}>
      {!isNew && <input type="hidden" name="original" value={initial.topic} />}
      <div className="form-grid">
        <label className="field">
          <span>주제 이름</span>
          <input name="topic" defaultValue={initial.topic} required />
        </label>
        <label className="field">
          <span>과목</span>
          <select name="subject" defaultValue={initial.subject}>
            {subjects.map((s, i) => (
              <option key={i} value={i}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>정렬 순서</span>
          <input name="sortOrder" type="number" defaultValue={initial.sortOrder} />
        </label>
      </div>
      <label className="field">
        <span>요약</span>
        <textarea name="summary" defaultValue={initial.summary} rows={2} />
      </label>
      <label className="field">
        <span>검색 별칭</span>
        <input name="aliases" defaultValue={initial.aliases} placeholder="공백으로 구분" />
      </label>
      {!isNew && <p className="hint quiet">이름을 바꾸면 이 주제로 분류된 문제와 사용자 체크 기록도 새 이름으로 옮겨집니다.</p>}
      <div className="page-actions" style={{ marginTop: 0 }}>
        <div>
          {state?.error && <p className="form-error" role="alert">{state.error}</p>}
          {state?.ok && <p className="form-ok" role="status">{state.ok}</p>}
        </div>
        <span className="inline-form">
          {!isNew && (
            <ActionButton
              action={deleteTopic.bind(null, initial.topic)}
              confirm={`‘${initial.topic}’ 주제를 체크리스트에서 삭제할까요? 사용자들의 이 주제 체크 기록도 지워집니다.`}
              className="btn danger"
            >
              삭제
            </ActionButton>
          )}
          <button className="btn solid" type="submit" disabled={pending}>
            {pending ? '저장 중…' : isNew ? '주제 추가' : '저장'}
          </button>
        </span>
      </div>
    </form>
  );
}
