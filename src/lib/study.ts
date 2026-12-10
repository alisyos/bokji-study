/** 기존 app.js의 학습 집계 로직(순수 함수). qa와 data를 인자로 받는다. */
import { subjects } from './constants';
import type { KeyTopic, Question, Rec, StudyData } from './types';

const countFmt = new Intl.NumberFormat('ko-KR');
export const fmt = (n: number) => countFmt.format(n);
export const perc = (a: number, b: number) => (b ? Math.round((a * 100) / b) : 0);
export const normalized = (s: unknown) =>
  String(s ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '');

export const rec = (data: StudyData, q: Question): Rec | undefined => data.records[q.id];
export const know = (q: Question) => q.topic || subjects[q.subject];
export const topicKey = (q: Question) => q.topic || '과목 ' + q.subject;
export const isCorrect = (q: Question, selected: number) => q.answers.length === 0 || q.answers.includes(selected);

/** Fisher–Yates로 섞은 새 배열을 돌려준다(원본은 그대로). */
export function shuffled<T>(items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export type Metrics = { tried: number; correct: number; wrong: number; accuracy: number | null; total: number };

export function metrics(data: StudyData, items: Question[]): Metrics {
  let tried = 0,
    correct = 0,
    wrong = 0;
  for (const q of items) {
    const r = rec(data, q);
    if (!r) continue;
    tried++;
    if (r.ok) correct++;
    else wrong++;
  }
  return { tried, correct, wrong, accuracy: tried ? perc(correct, tried) : null, total: items.length };
}

export type RepeatTopic = { topic: string; key: string; miss: number; pending: number; sub: number };

export function repeatTopics(qa: Question[], data: StudyData): RepeatTopic[] {
  const counts = new Map<string, RepeatTopic>();
  for (const q of qa) {
    const r = rec(data, q);
    if (!r?.miss) continue;
    const key = topicKey(q);
    const row = counts.get(key) || { topic: know(q), key, miss: 0, pending: 0, sub: q.subject };
    row.miss += r.miss;
    if (!r.ok) row.pending++;
    counts.set(key, row);
  }
  return [...counts.values()]
    .filter((t) => t.miss >= 2)
    .sort((a, b) => b.pending - a.pending || b.miss - a.miss || a.topic.localeCompare(b.topic, 'ko'));
}

export function recentWrong(qa: Question[], data: StudyData) {
  return qa.filter((q) => rec(data, q) && !rec(data, q)!.ok).sort((a, b) => rec(data, b)!.time - rec(data, a)!.time);
}

export function wrongHistory(qa: Question[], data: StudyData) {
  return qa.filter((q) => rec(data, q)?.miss).sort((a, b) => rec(data, b)!.time - rec(data, a)!.time);
}

export function practiceTopic(qa: Question[], data: StudyData, key: string) {
  const all = qa.filter((q) => topicKey(q) === key);
  const weight = (q: Question) => {
    const r = rec(data, q);
    return r && !r.ok ? 3 : q.type === 'practice' && !r ? 2 : !r ? 1 : 0;
  };
  return [...all].sort((a, b) => weight(b) - weight(a) || Number(Boolean(b.explain)) - Number(Boolean(a.explain)));
}

export type SubjectStat = Metrics & { sub: number };

export function studySubjects(qa: Question[], data: StudyData): SubjectStat[] {
  const order = [3, 4, 5, 6, 2, 0, 1, 7];
  return order.map((sub) => ({ sub, ...metrics(data, qa.filter((q) => q.subject === sub)) }));
}

export type BankFilters = { text: string; type: string; subject: string; year: string; status: string; page: number };
export const defaultFilters: BankFilters = { text: '', type: 'all', subject: 'all', year: 'all', status: 'all', page: 0 };

export function matched(qa: Question[], data: StudyData, topics: KeyTopic[], filters: BankFilters) {
  const aliases = new Map(topics.map((t) => [t.topic, t.aliases]));
  const needle = normalized(filters.text);
  const tokens = filters.text.split(/\s+/).map(normalized).filter(Boolean);
  return qa.filter((q) => {
    const r = rec(data, q);
    if (filters.type !== 'all' && q.type !== filters.type) return false;
    if (filters.subject !== 'all' && q.subject !== Number(filters.subject)) return false;
    if (filters.year !== 'all' && q.year !== Number(filters.year)) return false;
    if (filters.status === 'new' && r) return false;
    if (filters.status === 'wrong' && (!r || r.ok)) return false;
    if (filters.status === 'correct' && !r?.ok) return false;
    if (filters.status === 'saved' && !data.saved[q.id]) return false;
    if (!needle) return true;
    const haystack = normalized(
      [q.prompt, subjects[q.subject], q.topic, q.options.join(' '), q.year, q.concept, q.topic ? aliases.get(q.topic) : ''].join(' '),
    );
    return haystack.includes(needle) || tokens.every((token) => haystack.includes(token));
  });
}

export function filtersToQuery(f: Partial<BankFilters>) {
  const p = new URLSearchParams();
  if (f.text) p.set('q', f.text);
  if (f.type && f.type !== 'all') p.set('type', f.type);
  if (f.subject && f.subject !== 'all') p.set('subject', f.subject);
  if (f.year && f.year !== 'all') p.set('year', f.year);
  if (f.status && f.status !== 'all') p.set('status', f.status);
  if (f.page) p.set('page', String(f.page + 1));
  const s = p.toString();
  return '/bank' + (s ? '?' + s : '');
}

export function filtersFromQuery(p: URLSearchParams): BankFilters {
  return {
    text: p.get('q') ?? '',
    type: p.get('type') ?? 'all',
    subject: p.get('subject') ?? 'all',
    year: p.get('year') ?? 'all',
    status: p.get('status') ?? 'all',
    page: Math.max(0, Number(p.get('page') ?? 1) - 1 || 0),
  };
}
