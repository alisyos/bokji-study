'use client';

import { useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { saveQuestion, uploadImage, type QuestionInput } from '@/app/actions/admin';
import { subjects } from '@/lib/constants';

export type QuestionFormValue = {
  id?: string;
  type: 'past' | 'practice';
  subject: number;
  year: number | null;
  period: number | null;
  number: number | null;
  topic: string;
  prompt: string;
  options: string[];
  answers: number[];
  explain: string;
  concept: string;
  media: string[];
  visualRequired: boolean;
  sortOrder: number | null;
};

export const emptyQuestion: QuestionFormValue = {
  type: 'practice',
  subject: 0,
  year: null,
  period: null,
  number: null,
  topic: '',
  prompt: '',
  options: ['', '', '', '', ''],
  answers: [],
  explain: '',
  concept: '',
  media: [],
  visualRequired: false,
  sortOrder: null,
};

export function QuestionForm({ initial, topics }: { initial: QuestionFormValue; topics: string[] }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [allCorrect, setAllCorrect] = useState(Boolean(initial.id) && initial.answers.length === 0);
  const [msg, setMsg] = useState<{ ok?: string; error?: string }>({});
  const [saving, startSaving] = useTransition();
  const [uploading, setUploading] = useState(false);
  const [mediaPath, setMediaPath] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);
  const isNew = !v.id;

  const set = <K extends keyof QuestionFormValue>(k: K, val: QuestionFormValue[K]) => setV((p) => ({ ...p, [k]: val }));
  const num = (s: string) => (s === '' ? null : Number(s));

  const setOption = (i: number, text: string) => set('options', v.options.map((o, j) => (j === i ? text : o)));
  const removeOption = (i: number) =>
    setV((p) => ({
      ...p,
      options: p.options.filter((_, j) => j !== i),
      answers: p.answers.filter((a) => a !== i).map((a) => (a > i ? a - 1 : a)),
    }));
  const toggleAnswer = (i: number) =>
    set('answers', v.answers.includes(i) ? v.answers.filter((a) => a !== i) : [...v.answers, i].sort((a, b) => a - b));

  const upload = async (file: File) => {
    setUploading(true);
    setMsg({});
    const fd = new FormData();
    fd.set('file', file);
    try {
      const r = await uploadImage(fd);
      if (r.error) setMsg({ error: r.error });
      else if (r.url) setV((p) => ({ ...p, media: [...p.media, r.url!] }));
    } catch {
      setMsg({ error: '이미지를 올리지 못했습니다. 파일 크기(4MB 이하)를 확인하세요.' });
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setMsg({});
    const payload: QuestionInput = { ...v, allCorrect, answers: allCorrect ? [] : v.answers };
    startSaving(async () => {
      try {
        const r = await saveQuestion(payload);
        if (r.error) {
          setMsg({ error: r.error });
          return;
        }
        setMsg({ ok: r.ok });
        if (isNew && r.id) router.push('/admin/questions/' + encodeURIComponent(r.id) + '?created=1');
        else router.refresh();
      } catch (err) {
        setMsg({ error: err instanceof Error ? err.message : '저장하지 못했습니다.' });
      }
    });
  };

  return (
    <form className="form" onSubmit={submit}>
      <section className="panel form">
        <div className="panel-title">
          <h2>기본 정보</h2>
          {v.id && <code>{v.id}</code>}
        </div>
        <div className="form-grid">
          <label className="field">
            <span>유형</span>
            <select value={v.type} onChange={(e) => set('type', e.target.value as 'past' | 'practice')} disabled={!isNew}>
              <option value="practice">예상문제</option>
              <option value="past">기출문제</option>
            </select>
            {!isNew && <span className="hint">유형은 만든 뒤 바꿀 수 없습니다.</span>}
          </label>
          <label className="field">
            <span>과목</span>
            <select value={v.subject} onChange={(e) => set('subject', Number(e.target.value))}>
              {subjects.map((s, i) => (
                <option key={i} value={i}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          {v.type === 'past' && (
            <>
              <label className="field">
                <span>연도</span>
                <input type="number" min={2000} max={2100} value={v.year ?? ''} onChange={(e) => set('year', num(e.target.value))} disabled={!isNew} required />
              </label>
              <label className="field">
                <span>교시</span>
                <select value={v.period ?? ''} onChange={(e) => set('period', num(e.target.value))} disabled={!isNew} required>
                  <option value="">선택</option>
                  <option value="1">1교시</option>
                  <option value="2">2교시</option>
                  <option value="3">3교시</option>
                </select>
              </label>
              <label className="field">
                <span>번호</span>
                <input type="number" min={1} max={200} value={v.number ?? ''} onChange={(e) => set('number', num(e.target.value))} disabled={!isNew} required />
              </label>
            </>
          )}
        </div>
        {v.type === 'past' && !isNew && <p className="quiet">기출의 연도·교시·번호는 문제 ID(p-연도-교시-번호)에 쓰이므로 바꿀 수 없습니다.</p>}
        <label className="field">
          <span>주제</span>
          <input list="topic-list" value={v.topic} onChange={(e) => set('topic', e.target.value)} placeholder="핵심 주제를 고르거나 직접 입력 (비워 두면 과목 기준)" />
          <datalist id="topic-list">
            {topics.map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
        </label>
        <label className="field">
          <span>문제 지문</span>
          <textarea value={v.prompt} onChange={(e) => set('prompt', e.target.value)} required rows={5} />
          <span className="hint">보기(ㄱ, ㄴ, ㄷ…)는 줄을 바꿔 입력하면 그대로 표시됩니다.</span>
        </label>
      </section>

      <section className="panel form">
        <div className="panel-title">
          <h2>선택지와 정답</h2>
          <span className="quiet">정답인 선택지에 체크 (복수 정답 가능)</span>
        </div>
        {v.options.map((o, i) => (
          <div className="option-row" key={i}>
            <input
              type="checkbox"
              aria-label={`${i + 1}번을 정답으로 표시`}
              checked={!allCorrect && v.answers.includes(i)}
              disabled={allCorrect}
              onChange={() => toggleAnswer(i)}
            />
            <label className="field">
              <span>{i + 1}번</span>
              <textarea value={o} onChange={(e) => setOption(i, e.target.value)} required rows={1} />
            </label>
            <button type="button" className="btn outline small" style={{ marginTop: 26 }} onClick={() => removeOption(i)} disabled={v.options.length <= 2}>
              삭제
            </button>
          </div>
        ))}
        <div className="page-actions" style={{ marginTop: 0 }}>
          <button type="button" className="btn outline small" onClick={() => set('options', [...v.options, ''])} disabled={v.options.length >= 8}>
            선택지 추가
          </button>
          <label className="inline-form quiet">
            <input type="checkbox" checked={allCorrect} onChange={(e) => setAllCorrect(e.target.checked)} /> 전원 정답 처리(어느 선택지든 정답)
          </label>
        </div>
      </section>

      <section className="panel form">
        <div className="panel-title">
          <h2>해설</h2>
        </div>
        <label className="field">
          <span>해설</span>
          <textarea value={v.explain} onChange={(e) => set('explain', e.target.value)} rows={4} />
          <span className="hint">비워 두면 채점 근거 문구가 자동으로 표시됩니다.</span>
        </label>
        <label className="field">
          <span>핵심 개념</span>
          <textarea value={v.concept} onChange={(e) => set('concept', e.target.value)} rows={3} />
        </label>
      </section>

      <section className="panel form">
        <div className="panel-title">
          <h2>이미지</h2>
          <span className="quiet">도표·수식 등 시험지 원본 이미지</span>
        </div>
        {v.media.length > 0 && (
          <div className="media-list">
            {v.media.map((src, i) => (
              <div className="media-item" key={src + i}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" />
                <code>{src}</code>
                <button type="button" className="btn danger small" onClick={() => set('media', v.media.filter((_, j) => j !== i))}>
                  빼기
                </button>
              </div>
            ))}
          </div>
        )}
        <div className="form-grid">
          <label className="field">
            <span>이미지 올리기</span>
            <input
              ref={fileInput}
              type="file"
              accept="image/*"
              disabled={uploading}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) upload(f);
              }}
            />
            <span className="hint">{uploading ? '올리는 중…' : '4MB 이하 이미지'}</span>
          </label>
          <div className="field">
            <label htmlFor="media-path">기존 이미지 경로 추가</label>
            <div className="inline-form">
              <input id="media-path" value={mediaPath} onChange={(e) => setMediaPath(e.target.value)} placeholder="/original/p-2026-1-1.webp" style={{ width: 230 }} />
              <button
                type="button"
                className="btn outline small"
                disabled={!mediaPath.trim()}
                onClick={() => {
                  set('media', [...v.media, mediaPath.trim()]);
                  setMediaPath('');
                }}
              >
                추가
              </button>
            </div>
          </div>
        </div>
        <label className="inline-form quiet">
          <input type="checkbox" checked={v.visualRequired} onChange={(e) => set('visualRequired', e.target.checked)} /> 이미지를 펼친 상태로 보여 주기(도표가 꼭 필요한 문항)
        </label>
        <label className="field" style={{ maxWidth: 220 }}>
          <span>정렬 순서</span>
          <input type="number" value={v.sortOrder ?? ''} onChange={(e) => set('sortOrder', num(e.target.value))} placeholder="비우면 맨 뒤" />
          <span className="hint">작을수록 문제 은행 앞쪽에 표시</span>
        </label>
      </section>

      <div className="page-actions">
        <div>
          {msg.error && (
            <p className="form-error" role="alert">
              {msg.error}
            </p>
          )}
          {msg.ok && (
            <p className="form-ok" role="status">
              {msg.ok}
            </p>
          )}
        </div>
        <div className="inline-form">
          <button type="button" className="btn outline" onClick={() => router.push('/admin/questions')}>
            목록으로
          </button>
          <button type="submit" className="btn solid" disabled={saving || uploading}>
            {saving ? '저장 중…' : isNew ? '문제 추가' : '변경 저장'}
          </button>
        </div>
      </div>
    </form>
  );
}
