'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import * as actions from '@/app/actions/study';
import { LEGACY_STORE_KEY, NOTE_LIMIT } from '@/lib/constants';
import { isCorrect, shuffled } from '@/lib/study';
import type { KeyTopic, Question, QuizSession, StudyData } from '@/lib/types';

export type SessionUser = { id: string; name: string; email: string; role: 'user' | 'admin' };

type Ctx = {
  user: SessionUser;
  qa: Question[];
  byId: Map<string, Question>;
  topics: KeyTopic[];
  data: StudyData;
  quiz: QuizSession | null;
  announce: (msg: string) => void;
  start: (items: Question[], back: string) => void;
  resume: () => void;
  goNext: (session: QuizSession) => void;
  grade: (q: Question, selected: number) => void;
  toggleSaved: (id: string) => void;
  setChecked: (topic: string, checked: boolean) => void;
  setNote: (id: string, body: string) => void;
};

const StudyContext = createContext<Ctx | null>(null);

export function useStudy() {
  const ctx = useContext(StudyContext);
  if (!ctx) throw new Error('StudyProvider가 필요합니다.');
  return ctx;
}

const failMsg = '서버에 저장하지 못했습니다. 네트워크 상태를 확인한 뒤 다시 시도하세요.';

export function StudyProvider({
  user,
  qa,
  topics,
  initialData,
  children,
}: {
  user: SessionUser;
  qa: Question[];
  topics: KeyTopic[];
  initialData: StudyData;
  children: ReactNode;
}) {
  const router = useRouter();
  const [data, setData] = useState(initialData);
  const [quiz, setQuiz] = useState<QuizSession | null>(initialData.session);
  const [toast, setToast] = useState('');
  const [legacy, setLegacy] = useState<unknown>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const noteTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const pendingNotes = useRef(new Map<string, string>());
  const byId = useMemo(() => new Map(qa.map((q) => [q.id, q])), [qa]);

  const announce = useCallback((msg: string) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 3500);
  }, []);

  const persistSession = useCallback(
    (session: QuizSession) => {
      const last = session.ids[session.index];
      setQuiz(session);
      setData((d) => ({ ...d, last, session }));
      actions.saveSession(last, session).catch(() => announce(failMsg));
      return last;
    },
    [announce],
  );

  const start = useCallback(
    (items: Question[], back: string) => {
      if (!items.length) {
        announce('이 조건에 해당하는 문항이 없습니다.');
        return;
      }
      const last = persistSession({ ids: items.map((q) => q.id), index: 0, back });
      router.push('/quiz/' + encodeURIComponent(last));
    },
    [announce, persistSession, router],
  );

  const resume = useCallback(() => {
    const session = data.session;
    if (session && byId.has(session.ids[session.index])) {
      setQuiz(session);
      router.push('/quiz/' + encodeURIComponent(session.ids[session.index]));
      return;
    }
    if (data.last && byId.has(data.last)) {
      start([byId.get(data.last)!], '/');
      return;
    }
    start(
      shuffled(qa.filter((q) => q.type === 'practice')),
      '/',
    );
  }, [byId, data.last, data.session, qa, router, start]);

  const goNext = useCallback(
    (session: QuizSession) => {
      const last = persistSession({ ...session, index: session.index + 1 });
      router.push('/quiz/' + encodeURIComponent(last));
    },
    [persistSession, router],
  );

  const grade = useCallback(
    (q: Question, selected: number) => {
      const ok = isCorrect(q, selected);
      // 낙관적 업데이트 후 서버 판정값으로 맞춘다.
      setData((d) => {
        const before = d.records[q.id] || { attempts: 0, miss: 0 };
        return {
          ...d,
          records: { ...d.records, [q.id]: { attempts: before.attempts + 1, miss: before.miss + Number(!ok), ok, time: Date.now() } },
        };
      });
      actions
        .gradeQuestion(q.id, selected)
        .then(({ questionId, ...r }) => setData((d) => ({ ...d, records: { ...d.records, [questionId]: r } })))
        .catch(() => announce(failMsg));
    },
    [announce],
  );

  const toggleSaved = useCallback(
    (id: string) => {
      const next = !data.saved[id];
      setData((d) => {
        const saved = { ...d.saved };
        if (next) saved[id] = true;
        else delete saved[id];
        return { ...d, saved };
      });
      actions
        .setSaved(id, next)
        .then(() => announce(next ? '문제를 저장했습니다.' : '저장을 해제했습니다.'))
        .catch(() => announce(failMsg));
    },
    [announce, data.saved],
  );

  const setChecked = useCallback(
    (topic: string, checked: boolean) => {
      setData((d) => ({ ...d, checked: { ...d.checked, [topic]: checked } }));
      actions.setChecked(topic, checked).catch(() => announce(failMsg));
    },
    [announce],
  );

  const setNote = useCallback(
    (id: string, body: string) => {
      const text = body.slice(0, NOTE_LIMIT);
      setData((d) => ({ ...d, notes: { ...d.notes, [id]: text } }));
      const timers = noteTimers.current;
      pendingNotes.current.set(id, text);
      clearTimeout(timers.get(id));
      timers.set(
        id,
        setTimeout(() => {
          timers.delete(id);
          pendingNotes.current.delete(id);
          actions.saveNote(id, text).catch(() => announce(failMsg));
        }, 800),
      );
    },
    [announce],
  );

  // 기존 정적 사이트에서 이 브라우저에 저장해 둔 기록이 있으면 가져오기를 제안한다.
  useEffect(() => {
    let found: unknown = null;
    try {
      const raw = localStorage.getItem(LEGACY_STORE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<StudyData>;
        const hasAny = ['records', 'notes', 'saved', 'checked'].some(
          (k) => Object.keys((parsed as Record<string, object>)[k] || {}).length > 0,
        );
        if (hasAny) found = parsed;
      }
    } catch {
      found = null;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage는 마운트 후에만 읽을 수 있다
    if (found) setLegacy(found);
  }, []);

  // 페이지를 떠나기 전에 저장 대기 중인 메모를 즉시 보낸다.
  useEffect(() => {
    const timers = noteTimers.current;
    const pending = pendingNotes.current;
    const flush = () => {
      for (const [id, text] of pending) {
        clearTimeout(timers.get(id));
        timers.delete(id);
        actions.saveNote(id, text).catch(() => {});
      }
      pending.clear();
    };
    window.addEventListener('pagehide', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, []);

  const ctx = useMemo<Ctx>(
    () => ({ user, qa, byId, topics, data, quiz, announce, start, resume, goNext, grade, toggleSaved, setChecked, setNote }),
    [user, qa, byId, topics, data, quiz, announce, start, resume, goNext, grade, toggleSaved, setChecked, setNote],
  );

  return (
    <StudyContext.Provider value={ctx}>
      {legacy !== null && <LegacyImport raw={legacy} onDone={() => setLegacy(null)} announce={announce} />}
      {children}
      <div className="toast" role="status">
        {toast}
      </div>
    </StudyContext.Provider>
  );
}

function LegacyImport({ raw, onDone, announce }: { raw: unknown; onDone: () => void; announce: (m: string) => void }) {
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try {
      const r = await actions.importLocalData(raw);
      localStorage.removeItem(LEGACY_STORE_KEY);
      announce(`풀이 기록 ${r.records}건, 메모 ${r.notes}건을 계정으로 가져왔습니다.`);
      window.location.reload();
    } catch {
      setBusy(false);
      announce('기존 기록을 가져오지 못했습니다. 잠시 후 다시 시도하세요.');
    }
  };
  const dismiss = () => {
    localStorage.removeItem(LEGACY_STORE_KEY);
    onDone();
  };
  return (
    <div className="import-banner" role="region" aria-label="기존 기록 가져오기">
      <p>
        <strong>이 브라우저에 이전 사이트의 학습 기록이 있습니다.</strong> 계정으로 가져오면 다른 기기에서도 이어서 볼 수 있습니다.
        (이미 계정에 있는 문항 기록은 유지됩니다.)
      </p>
      <div className="actions">
        <button className="btn solid" type="button" onClick={run} disabled={busy}>
          {busy ? '가져오는 중…' : '계정으로 가져오기'}
        </button>
        <button className="btn outline" type="button" onClick={dismiss} disabled={busy}>
          가져오지 않기
        </button>
      </div>
    </div>
  );
}
