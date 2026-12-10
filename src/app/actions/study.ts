'use server';

import { and, desc, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { getDb, schema } from '@/db';
import { NOTE_LIMIT } from '@/lib/constants';
import { requireUser } from '@/lib/session';
import type { Attempt, Rec } from '@/lib/types';

const id = z.string().min(1).max(100);

/** 서버에서 정답을 판정하고 풀이 기록을 갱신한다. */
export async function gradeQuestion(questionId: string, selected: number): Promise<Rec & { questionId: string }> {
  const user = await requireUser();
  id.parse(questionId);
  z.number().int().min(0).max(20).parse(selected);
  const db = await getDb();
  const [q] = await db
    .select({ answers: schema.questions.answers })
    .from(schema.questions)
    .where(eq(schema.questions.id, questionId));
  if (!q) throw new Error('문제를 찾을 수 없습니다.');
  const ok = q.answers.length === 0 || q.answers.includes(selected);
  const time = Date.now();
  await db.insert(schema.userAttempts).values({ userId: user.id, questionId, selected, ok, time });
  const [row] = await db
    .insert(schema.userRecords)
    .values({ userId: user.id, questionId, attempts: 1, miss: ok ? 0 : 1, ok, time })
    .onConflictDoUpdate({
      target: [schema.userRecords.userId, schema.userRecords.questionId],
      set: {
        attempts: sql`${schema.userRecords.attempts} + 1`,
        miss: sql`${schema.userRecords.miss} + ${ok ? 0 : 1}`,
        ok,
        time,
      },
    })
    .returning();
  return { questionId, attempts: row.attempts, miss: row.miss, ok: row.ok, time: row.time };
}

/** 이 사용자가 해당 문제에서 고른 답을 최신순으로 돌려준다. */
export async function getAttempts(questionId: string): Promise<Attempt[]> {
  const user = await requireUser();
  id.parse(questionId);
  const db = await getDb();
  return db
    .select({ selected: schema.userAttempts.selected, ok: schema.userAttempts.ok, time: schema.userAttempts.time })
    .from(schema.userAttempts)
    .where(and(eq(schema.userAttempts.userId, user.id), eq(schema.userAttempts.questionId, questionId)))
    .orderBy(desc(schema.userAttempts.time), desc(schema.userAttempts.id))
    .limit(50);
}

export async function setSaved(questionId: string, saved: boolean) {
  const user = await requireUser();
  id.parse(questionId);
  const db = await getDb();
  if (saved) {
    await db.insert(schema.userSaved).values({ userId: user.id, questionId }).onConflictDoNothing();
  } else {
    await db
      .delete(schema.userSaved)
      .where(and(eq(schema.userSaved.userId, user.id), eq(schema.userSaved.questionId, questionId)));
  }
}

export async function setChecked(topic: string, checked: boolean) {
  const user = await requireUser();
  z.string().min(1).max(200).parse(topic);
  const db = await getDb();
  if (checked) {
    await db.insert(schema.userChecked).values({ userId: user.id, topic }).onConflictDoNothing();
  } else {
    await db.delete(schema.userChecked).where(and(eq(schema.userChecked.userId, user.id), eq(schema.userChecked.topic, topic)));
  }
}

export async function saveNote(questionId: string, body: string) {
  const user = await requireUser();
  id.parse(questionId);
  const text = String(body).slice(0, NOTE_LIMIT);
  const db = await getDb();
  if (!text) {
    await db.delete(schema.userNotes).where(and(eq(schema.userNotes.userId, user.id), eq(schema.userNotes.questionId, questionId)));
    return;
  }
  await db
    .insert(schema.userNotes)
    .values({ userId: user.id, questionId, body: text })
    .onConflictDoUpdate({ target: [schema.userNotes.userId, schema.userNotes.questionId], set: { body: text } });
}

const sessionSchema = z
  .object({ ids: z.array(id).max(2000), index: z.number().int().min(0), back: z.string().max(500) })
  .nullable();

export async function saveSession(last: string | null, session: z.infer<typeof sessionSchema>) {
  const user = await requireUser();
  const parsed = sessionSchema.parse(session);
  const db = await getDb();
  await db
    .insert(schema.userState)
    .values({ userId: user.id, last, session: parsed })
    .onConflictDoUpdate({ target: schema.userState.userId, set: { last, session: parsed } });
}

const legacySchema = z.object({
  records: z.record(z.string(), z.object({ attempts: z.number(), miss: z.number(), ok: z.boolean(), time: z.number() })).default({}),
  checked: z.record(z.string(), z.boolean()).default({}),
  notes: z.record(z.string(), z.string()).default({}),
  saved: z.record(z.string(), z.boolean()).default({}),
  last: z.string().nullable().default(null),
  session: z.object({ ids: z.array(z.string()), index: z.number(), back: z.string() }).nullable().default(null),
});

function chunk<T>(arr: T[], size: number) {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

/** 이 브라우저(localStorage)에 남아 있던 기존 학습 기록을 계정으로 옮긴다. 이미 있는 기록은 덮어쓰지 않는다. */
export async function importLocalData(raw: unknown) {
  const user = await requireUser();
  const data = legacySchema.parse(raw);
  const db = await getDb();
  const records = Object.entries(data.records).map(([questionId, r]) => ({
    userId: user.id,
    questionId,
    attempts: Math.max(0, Math.round(r.attempts)),
    miss: Math.max(0, Math.round(r.miss)),
    ok: r.ok,
    time: Math.round(r.time),
  }));
  for (const part of chunk(records, 200)) await db.insert(schema.userRecords).values(part).onConflictDoNothing();
  const notes = Object.entries(data.notes)
    .filter(([, body]) => body)
    .map(([questionId, body]) => ({ userId: user.id, questionId, body: body.slice(0, NOTE_LIMIT) }));
  for (const part of chunk(notes, 200)) await db.insert(schema.userNotes).values(part).onConflictDoNothing();
  const saved = Object.entries(data.saved)
    .filter(([, v]) => v)
    .map(([questionId]) => ({ userId: user.id, questionId }));
  for (const part of chunk(saved, 200)) await db.insert(schema.userSaved).values(part).onConflictDoNothing();
  const checked = Object.entries(data.checked)
    .filter(([, v]) => v)
    .map(([topic]) => ({ userId: user.id, topic }));
  for (const part of chunk(checked, 200)) await db.insert(schema.userChecked).values(part).onConflictDoNothing();
  if (data.last || data.session) {
    const back = data.session?.back ?? '/';
    const session = data.session ? { ...data.session, back: back.startsWith('/') ? back : back === 'home' ? '/' : '/' + back } : null;
    await db.insert(schema.userState).values({ userId: user.id, last: data.last, session }).onConflictDoNothing();
  }
  return { records: records.length, notes: notes.length, saved: saved.length, checked: checked.length };
}
