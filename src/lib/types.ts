export type QuestionType = 'past' | 'practice';

export type Question = {
  id: string;
  type: QuestionType;
  subject: number;
  year: number | null;
  period: number | null;
  number: number | null;
  topic: string | null;
  prompt: string;
  options: string[];
  answers: number[];
  explain: string | null;
  concept: string | null;
  media: string[];
  visualRequired: boolean;
};

export type KeyTopic = { topic: string; subject: number; summary: string; aliases: string };

export type Rec = { attempts: number; miss: number; ok: boolean; time: number };

export type Attempt = { selected: number; ok: boolean; time: number };

export type QuizSession = { ids: string[]; index: number; back: string };

export type StudyData = {
  records: Record<string, Rec>;
  checked: Record<string, boolean>;
  notes: Record<string, string>;
  saved: Record<string, boolean>;
  last: string | null;
  session: QuizSession | null;
};

export const blankData = (): StudyData => ({ records: {}, checked: {}, notes: {}, saved: {}, last: null, session: null });
