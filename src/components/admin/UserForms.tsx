'use client';

import { useActionState, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { createUser, deleteUser, resetPassword, setRole, updateUserName, type ActionResult } from '@/app/actions/admin';

export function CreateUserForm() {
  const [state, action, pending] = useActionState(createUser, undefined);
  return (
    <form className="form" action={action} key={state?.ok}>
      <label className="field">
        <span>이메일</span>
        <input name="email" type="email" required autoComplete="off" />
      </label>
      <label className="field">
        <span>이름</span>
        <input name="name" autoComplete="off" />
      </label>
      <label className="field">
        <span>초기 비밀번호</span>
        <input name="password" type="text" minLength={8} required autoComplete="off" />
        <span className="hint">8자 이상. 사용자는 로그인 후 ‘내 계정’에서 바꿀 수 있습니다.</span>
      </label>
      <label className="field">
        <span>권한</span>
        <select name="role" defaultValue="user">
          <option value="user">일반 사용자</option>
          <option value="admin">관리자</option>
        </select>
      </label>
      {state?.error && <p className="form-error" role="alert">{state.error}</p>}
      {state?.ok && <p className="form-ok" role="status">{state.ok}</p>}
      <div>
        <button className="btn solid" type="submit" disabled={pending}>
          {pending ? '만드는 중…' : '계정 만들기'}
        </button>
      </div>
    </form>
  );
}

type U = { id: string; name: string; email: string; role: 'user' | 'admin' };

export function UserActions({ user, isMe }: { user: U; isMe: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<ActionResult>({});
  const [password, setPassword] = useState('');
  const [name, setName] = useState(user.name);

  const run = (fn: () => Promise<ActionResult>, after?: () => void) =>
    start(async () => {
      try {
        const r = await fn();
        setMsg(r);
        if (!r.error) {
          after?.();
          router.refresh();
        }
      } catch (e) {
        setMsg({ error: e instanceof Error ? e.message : '처리하지 못했습니다.' });
      }
    });

  return (
    <div style={{ display: 'grid', gap: 7 }}>
      <span className="inline-form">
        <input value={name} onChange={(e) => setName(e.target.value)} aria-label={`${user.email} 이름`} placeholder="이름" />
        <button className="btn outline small" type="button" disabled={pending || name === user.name} onClick={() => run(() => updateUserName(user.id, name))}>
          이름 저장
        </button>
      </span>
      <span className="inline-form">
        <input type="text" value={password} onChange={(e) => setPassword(e.target.value)} aria-label={`${user.email} 새 비밀번호`} placeholder="새 비밀번호(8자 이상)" />
        <button
          className="btn outline small"
          type="button"
          disabled={pending || password.length < 8}
          onClick={() => run(() => resetPassword(user.id, password), () => setPassword(''))}
        >
          비밀번호 재설정
        </button>
      </span>
      <span className="inline-form">
        {user.role === 'admin' ? (
          <button className="btn outline small" type="button" disabled={pending || isMe} onClick={() => run(() => setRole(user.id, 'user'))}>
            관리자 해제
          </button>
        ) : (
          <button
            className="btn outline small"
            type="button"
            disabled={pending}
            onClick={() => window.confirm(`${user.email}에게 관리자 권한을 줄까요?`) && run(() => setRole(user.id, 'admin'))}
          >
            관리자 지정
          </button>
        )}
        <button
          className="btn danger small"
          type="button"
          disabled={pending || isMe}
          onClick={() =>
            window.confirm(`${user.email} 계정을 삭제할까요?\n이 사용자의 풀이 기록·메모도 모두 삭제되며 되돌릴 수 없습니다.`) && run(() => deleteUser(user.id))
          }
        >
          삭제
        </button>
      </span>
      {msg.error && <span className="form-error">{msg.error}</span>}
      {msg.ok && <span className="form-ok">{msg.ok}</span>}
    </div>
  );
}
