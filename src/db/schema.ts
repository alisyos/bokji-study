import {
  bigint,
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').notNull().unique(),
  name: text('name').notNull().default(''),
  passwordHash: text('password_hash').notNull(),
  role: text('role', { enum: ['user', 'admin'] }).notNull().default('user'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const questions = pgTable('questions', {
  id: text('id').primaryKey(),
  type: text('type', { enum: ['past', 'practice'] }).notNull(),
  subject: integer('subject').notNull(),
  year: integer('year'),
  period: integer('period'),
  number: integer('number'),
  topic: text('topic'),
  prompt: text('prompt').notNull(),
  options: jsonb('options').$type<string[]>().notNull(),
  answers: jsonb('answers').$type<number[]>().notNull(),
  explain: text('explain'),
  concept: text('concept'),
  media: jsonb('media').$type<string[]>().notNull().default([]),
  visualRequired: boolean('visual_required').notNull().default(false),
  sortOrder: integer('sort_order').notNull().default(0),
  active: boolean('active').notNull().default(true),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const keyTopics = pgTable('key_topics', {
  topic: text('topic').primaryKey(),
  subject: integer('subject').notNull(),
  summary: text('summary').notNull().default(''),
  aliases: text('aliases').notNull().default(''),
  sortOrder: integer('sort_order').notNull().default(0),
});

const userRef = () =>
  uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' });

export const userRecords = pgTable(
  'user_records',
  {
    userId: userRef(),
    questionId: text('question_id').notNull(),
    attempts: integer('attempts').notNull().default(0),
    miss: integer('miss').notNull().default(0),
    ok: boolean('ok').notNull(),
    time: bigint('time', { mode: 'number' }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.questionId] })],
);

/** 풀이 1회마다 고른 선택지를 남긴다(이전 답변 보기용). */
export const userAttempts = pgTable(
  'user_attempts',
  {
    id: bigint('id', { mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
    userId: userRef(),
    questionId: text('question_id').notNull(),
    selected: integer('selected').notNull(),
    ok: boolean('ok').notNull(),
    time: bigint('time', { mode: 'number' }).notNull(),
  },
  (t) => [index('user_attempts_user_question_time_idx').on(t.userId, t.questionId, t.time)],
);

export const userNotes = pgTable(
  'user_notes',
  {
    userId: userRef(),
    questionId: text('question_id').notNull(),
    body: text('body').notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.questionId] })],
);

export const userSaved = pgTable(
  'user_saved',
  {
    userId: userRef(),
    questionId: text('question_id').notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.questionId] })],
);

export const userChecked = pgTable(
  'user_checked',
  {
    userId: userRef(),
    topic: text('topic').notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.topic] })],
);

export type QuizSession = { ids: string[]; index: number; back: string };

export const userState = pgTable('user_state', {
  userId: uuid('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  last: text('last'),
  session: jsonb('session').$type<QuizSession | null>(),
});
