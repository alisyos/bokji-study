import 'server-only';
import { asc, eq } from 'drizzle-orm';
import { getDb, schema } from '@/db';
import { blankData, type KeyTopic, type Question, type StudyData } from './types';

export async function getQuestions(): Promise<Question[]> {
  const db = await getDb();
  const rows = await db
    .select({
      id: schema.questions.id,
      type: schema.questions.type,
      subject: schema.questions.subject,
      year: schema.questions.year,
      period: schema.questions.period,
      number: schema.questions.number,
      topic: schema.questions.topic,
      prompt: schema.questions.prompt,
      options: schema.questions.options,
      answers: schema.questions.answers,
      explain: schema.questions.explain,
      concept: schema.questions.concept,
      media: schema.questions.media,
      visualRequired: schema.questions.visualRequired,
    })
    .from(schema.questions)
    .where(eq(schema.questions.active, true))
    .orderBy(asc(schema.questions.sortOrder), asc(schema.questions.id));
  return rows;
}

export async function getKeyTopics(): Promise<KeyTopic[]> {
  const db = await getDb();
  return db
    .select({
      topic: schema.keyTopics.topic,
      subject: schema.keyTopics.subject,
      summary: schema.keyTopics.summary,
      aliases: schema.keyTopics.aliases,
    })
    .from(schema.keyTopics)
    .orderBy(asc(schema.keyTopics.sortOrder), asc(schema.keyTopics.topic));
}

export async function getUserData(userId: string): Promise<StudyData> {
  const db = await getDb();
  const [records, notes, saved, checked, state] = await Promise.all([
    db.select().from(schema.userRecords).where(eq(schema.userRecords.userId, userId)),
    db.select().from(schema.userNotes).where(eq(schema.userNotes.userId, userId)),
    db.select().from(schema.userSaved).where(eq(schema.userSaved.userId, userId)),
    db.select().from(schema.userChecked).where(eq(schema.userChecked.userId, userId)),
    db.select().from(schema.userState).where(eq(schema.userState.userId, userId)),
  ]);
  const data = blankData();
  for (const r of records) data.records[r.questionId] = { attempts: r.attempts, miss: r.miss, ok: r.ok, time: r.time };
  for (const n of notes) data.notes[n.questionId] = n.body;
  for (const s of saved) data.saved[s.questionId] = true;
  for (const c of checked) data.checked[c.topic] = true;
  data.last = state[0]?.last ?? null;
  data.session = state[0]?.session ?? null;
  return data;
}
