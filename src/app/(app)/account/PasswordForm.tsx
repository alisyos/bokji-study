'use client';

import { useActionState } from 'react';
import { changePassword } from '@/app/actions/auth';

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePassword, undefined);
  return (
    <form className="form" action={action} key={state?.ok}>
      <label className="field">
        <span>현재 비밀번호</span>
        <input name="current" type="password" autoComplete="current-password" required />
      </label>
      <label className="field">
        <span>새 비밀번호</span>
        <input name="next" type="password" autoComplete="new-password" minLength={8} required />
        <span className="hint">8자 이상</span>
      </label>
      <label className="field">
        <span>새 비밀번호 확인</span>
        <input name="confirm" type="password" autoComplete="new-password" minLength={8} required />
      </label>
      {state?.error && <p className="form-error" role="alert">{state.error}</p>}
      {state?.ok && <p className="form-ok" role="status">{state.ok}</p>}
      <div>
        <button className="btn solid" type="submit" disabled={pending}>
          {pending ? '변경 중…' : '비밀번호 변경'}
        </button>
      </div>
    </form>
  );
}
