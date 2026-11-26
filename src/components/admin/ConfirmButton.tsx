'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

type Result = { ok?: string; error?: string } | void;

/** 확인창을 띄운 뒤 서버 액션을 실행하고 결과 문구를 옆에 보여 준다. */
export function ActionButton({
  action,
  children,
  confirm,
  className = 'btn outline small',
  redirectTo,
}: {
  action: () => Promise<Result>;
  children: React.ReactNode;
  confirm?: string;
  className?: string;
  redirectTo?: string;
}) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok?: string; error?: string } | null>(null);
  const router = useRouter();
  return (
    <span className="inline-form">
      <button
        type="button"
        className={className}
        disabled={pending}
        onClick={() => {
          if (confirm && !window.confirm(confirm)) return;
          start(async () => {
            try {
              const r = await action();
              setMsg(r || null);
              if (redirectTo && !r?.error) router.push(redirectTo);
            } catch (e) {
              setMsg({ error: e instanceof Error ? e.message : '처리하지 못했습니다.' });
            }
          });
        }}
      >
        {pending ? '처리 중…' : children}
      </button>
      {msg?.error && <span className="form-error">{msg.error}</span>}
    </span>
  );
}
