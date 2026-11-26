import type { Question } from './types';

export const subjects = [
  '인간행동과 사회환경',
  '사회복지조사론',
  '사회복지실천론',
  '사회복지실천기술론',
  '지역사회복지론',
  '사회복지정책론',
  '사회복지행정론',
  '사회복지법제와 실천',
];

export const pages = {
  home: { path: '/', name: '대시보드', icon: 'home' },
  bank: { path: '/bank', name: '문제 은행', icon: 'book' },
  checks: { path: '/checks', name: '복습 체크리스트', icon: 'check' },
  wrong: { path: '/wrong', name: '오답노트', icon: 'notes' },
  progress: { path: '/progress', name: '학습 진도', icon: 'chart' },
  review: { path: '/review', name: '시험 직전 복습', icon: 'focus' },
  sources: { path: '/sources', name: '기출 자료실', icon: 'source' },
} as const;

/** Q-Net 공식 문제지·최종정답 게시글 번호 */
export const official: Record<number, [number, number]> = {
  2022: [5209468, 5210030],
  2023: [5211560, 5211782],
  2024: [5212808, 5212960],
  2025: [5224724, 5226924],
  2026: [5251924, 5255336],
};

export const years = Object.keys(official).map(Number).reverse();

export const qnet = (year: number, answers = false) =>
  'https://www.q-net.or.kr/cst003.do?artlSeq=' +
  official[year][answers ? 1 : 0] +
  '&boardId=Q004&gId=52&gSite=L&id=cst00302&menuType=' +
  (answers ? 'cst00310' : 'cst00309');

export const cbtReference = (q: Question) =>
  'https://cbtnow.kr/문제/' +
  (54792 + ((q.year ?? 0) - 2022) * 200 + ({ 1: 0, 2: 50, 3: 125 }[q.period ?? 1] ?? 0) + (q.number ?? 0)) +
  '/';

export const LEGACY_STORE_KEY = 'welfare-study-2026-v1';
export const NOTE_LIMIT = 2000;
