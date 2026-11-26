'use server';

import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { and, count, eq, max, ne, sql } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { getDb, schema } from '@/db';
import { subjects } from '@/lib/constants';
import { requireAdmin } from '@/lib/session';

export type ActionResult = { ok?: string; error?: string; id?: string };

/** 문제·주제가 바뀌면 학습 화면(레이아웃이 문제 목록을 읽음)을 새로 그리게 한다. */
function refreshStudy() {
  revalidatePath('/', 'layout');
}

const firstIssue = (e: z.ZodError) => e.issues[0]?.message ?? '입력값을 확인하세요.';

// ---------------------------------------------------------------- 문제

const optionalInt = (min: number, max: number) =>
  z.preprocess((v) => (v === '' || v === null || v === undefined ? null : Number(v)), z.number().int().min(min).max(max).nullable());

const questionSchema = z
  .object({
    id: z.string().optional(),
    type: z.enum(['past', 'practice']),
    subject: z.coerce.number().int().min(0).max(subjects.length - 1),
    year: optionalInt(2000, 2100),
    period: optionalInt(1, 3),
    number: optionalInt(1, 200),
    topic: z.string().trim().max(200),
    prompt: z.string().trim().min(1, '문제 지문을 입력하세요.').max(5000),
    options: z.array(z.string().trim().min(1, '빈 선택지가 있습니다.').max(1000)).min(2, '선택지는 2개 이상이어야 합니다.').max(8),
    answers: z.array(z.number().int().min(0)),
    allCorrect: z.boolean(),
    explain: z.string().trim().max(5000),
    concept: z.string().trim().max(2000),
    media: z.array(z.string().trim().min(1).max(1000)).max(10),
    visualRequired: z.boolean(),
    sortOrder: optionalInt(-1_000_000, 10_000_000),
  })
  .superRefine((q, ctx) => {
    if (q.type === 'past' && (q.year === null || q.period === null || q.number === null)) {
      ctx.addIssue({ code: 'custom', message: '기출문제는 연도·교시·번호를 모두 입력해야 합니다.' });
    }
    if (q.answers.some((a) => a >= q.options.length)) {
      ctx.addIssue({ code: 'custom', message: '정답 표시가 선택지 범위를 벗어났습니다.' });
    }
    if (!q.allCorrect && q.answers.length === 0) {
      ctx.addIssue({ code: 'custom', message: '정답을 하나 이상 고르거나 “전원 정답 처리”를 선택하세요.' });
    }
  });

export type QuestionInput = z.input<typeof questionSchema>;

export async function saveQuestion(input: QuestionInput): Promise<ActionResult> {
  await requireAdmin();
  const parsed = questionSchema.safeParse(input);
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const q = parsed.data;
  const db = await getDb();
  const values = {
    type: q.type,
    subject: q.subject,
    // 예상문제는 회차 정보를 갖지 않는다(기존 데이터와 동일).
    year: q.type === 'past' ? q.year : null,
    period: q.type === 'past' ? q.period : null,
    number: q.type === 'past' ? q.number : null,
    topic: q.topic || null,
    prompt: q.prompt,
    options: q.options,
    answers: q.allCorrect ? [] : [...new Set(q.answers)].sort((a, b) => a - b),
    explain: q.explain || null,
    concept: q.concept || null,
    media: q.media,
    visualRequired: q.visualRequired,
    updatedAt: new Date(),
  };

  if (q.id) {
    const [existing] = await db.select({ id: schema.questions.id }).from(schema.questions).where(eq(schema.questions.id, q.id));
    if (!existing) return { error: '수정할 문제를 찾을 수 없습니다.' };
    await db
      .update(schema.questions)
      .set({ ...values, ...(q.sortOrder !== null ? { sortOrder: q.sortOrder } : {}) })
      .where(eq(schema.questions.id, q.id));
    refreshStudy();
    return { ok: '저장했습니다.', id: q.id };
  }

  let id: string;
  if (q.type === 'past') {
    id = `p-${q.year}-${q.period}-${q.number}`;
    const [dup] = await db.select({ id: schema.questions.id }).from(schema.questions).where(eq(schema.questions.id, id));
    if (dup) return { error: `${q.year}년 ${q.period}교시 ${q.number}번 문항(${id})이 이미 있습니다.` };
  } else {
    const [row] = await db
      .select({ n: max(sql<number>`cast(substring(${schema.questions.id} from 3) as integer)`) })
      .from(schema.questions)
      .where(sql`${schema.questions.id} ~ '^m-[0-9]+$'`);
    id = 'm-' + ((Number(row?.n) || 0) + 1);
  }
  const [last] = await db.select({ n: max(schema.questions.sortOrder) }).from(schema.questions);
  await db.insert(schema.questions).values({ id, ...values, sortOrder: q.sortOrder ?? (Number(last?.n) || 0) + 10, active: true });
  refreshStudy();
  return { ok: '새 문제를 추가했습니다.', id };
}

export async function setQuestionActive(id: string, active: boolean) {
  await requireAdmin();
  const db = await getDb();
  await db.update(schema.questions).set({ active, updatedAt: new Date() }).where(eq(schema.questions.id, id));
  refreshStudy();
}

/** 영구 삭제: 문제와 함께 이 문제에 대한 모든 사용자의 풀이 기록·메모·저장도 지운다. */
export async function deleteQuestion(id: string): Promise<ActionResult> {
  await requireAdmin();
  const db = await getDb();
  await db.delete(schema.userRecords).where(eq(schema.userRecords.questionId, id));
  await db.delete(schema.userNotes).where(eq(schema.userNotes.questionId, id));
  await db.delete(schema.userSaved).where(eq(schema.userSaved.questionId, id));
  await db.delete(schema.questions).where(eq(schema.questions.id, id));
  refreshStudy();
  return { ok: '영구 삭제했습니다.' };
}

const MAX_IMAGE = 4 * 1024 * 1024;

export async function uploadImage(form: FormData): Promise<{ url?: string; error?: string }> {
  await requireAdmin();
  const file = form.get('file');
  if (!(file instanceof File) || file.size === 0) return { error: '이미지 파일을 선택하세요.' };
  if (!file.type.startsWith('image/')) return { error: '이미지 파일만 올릴 수 있습니다.' };
  if (file.size > MAX_IMAGE) return { error: '이미지는 4MB 이하만 올릴 수 있습니다.' };
  const ext = (file.name.split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) || 'png';

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const { put } = await import('@vercel/blob');
    const blob = await put(`questions/${randomUUID()}.${ext}`, file, { access: 'public', contentType: file.type });
    return { url: blob.url };
  }
  if (process.env.VERCEL) return { error: 'Vercel Blob 스토어가 연결되지 않았습니다(BLOB_READ_WRITE_TOKEN 없음).' };
  // 로컬 개발: public/uploads 에 저장
  const name = `${randomUUID()}.${ext}`;
  const dir = path.join(process.cwd(), 'public', 'uploads');
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), Buffer.from(await file.arrayBuffer()));
  return { url: `/uploads/${name}` };
}

// ---------------------------------------------------------------- 사용자

const emailSchema = z.string().trim().toLowerCase().email('올바른 이메일을 입력하세요.');
const passwordSchema = z.string().min(8, '비밀번호는 8자 이상이어야 합니다.').max(100);

export async function createUser(_: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  await requireAdmin();
  const parsed = z
    .object({
      email: emailSchema,
      name: z.string().trim().max(100),
      password: passwordSchema,
      role: z.enum(['user', 'admin']),
    })
    .safeParse({
      email: form.get('email'),
      name: form.get('name') ?? '',
      password: form.get('password'),
      role: form.get('role') || 'user',
    });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const db = await getDb();
  const [dup] = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.email, parsed.data.email));
  if (dup) return { error: '이미 등록된 이메일입니다.' };
  await db.insert(schema.users).values({
    email: parsed.data.email,
    name: parsed.data.name,
    role: parsed.data.role,
    passwordHash: await bcrypt.hash(parsed.data.password, 10),
  });
  revalidatePath('/admin/users');
  return { ok: `${parsed.data.email} 계정을 만들었습니다.` };
}

export async function resetPassword(userId: string, password: string): Promise<ActionResult> {
  await requireAdmin();
  const parsed = passwordSchema.safeParse(password);
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const db = await getDb();
  await db.update(schema.users).set({ passwordHash: await bcrypt.hash(parsed.data, 10) }).where(eq(schema.users.id, userId));
  return { ok: '비밀번호를 재설정했습니다.' };
}

async function otherAdminCount(userId: string) {
  const db = await getDb();
  const [row] = await db
    .select({ n: count() })
    .from(schema.users)
    .where(and(eq(schema.users.role, 'admin'), ne(schema.users.id, userId)));
  return row.n;
}

export async function setRole(userId: string, role: 'user' | 'admin'): Promise<ActionResult> {
  const me = await requireAdmin();
  if (role === 'user') {
    if (userId === me.id) return { error: '자기 자신의 관리자 권한은 해제할 수 없습니다.' };
    if ((await otherAdminCount(userId)) === 0) return { error: '마지막 관리자의 권한은 해제할 수 없습니다.' };
  }
  const db = await getDb();
  await db.update(schema.users).set({ role }).where(eq(schema.users.id, userId));
  revalidatePath('/admin/users');
  return { ok: role === 'admin' ? '관리자 권한을 부여했습니다.' : '관리자 권한을 해제했습니다.' };
}

export async function updateUserName(userId: string, name: string): Promise<ActionResult> {
  await requireAdmin();
  const db = await getDb();
  await db.update(schema.users).set({ name: String(name).trim().slice(0, 100) }).where(eq(schema.users.id, userId));
  revalidatePath('/admin/users');
  return { ok: '이름을 변경했습니다.' };
}

export async function deleteUser(userId: string): Promise<ActionResult> {
  const me = await requireAdmin();
  if (userId === me.id) return { error: '자기 자신은 삭제할 수 없습니다.' };
  const db = await getDb();
  const [target] = await db.select({ role: schema.users.role }).from(schema.users).where(eq(schema.users.id, userId));
  if (!target) return { error: '사용자를 찾을 수 없습니다.' };
  if (target.role === 'admin' && (await otherAdminCount(userId)) === 0) return { error: '마지막 관리자는 삭제할 수 없습니다.' };
  // 풀이 기록 등은 외래 키 cascade로 함께 삭제된다.
  await db.delete(schema.users).where(eq(schema.users.id, userId));
  revalidatePath('/admin/users');
  return { ok: '사용자를 삭제했습니다.' };
}

// ---------------------------------------------------------------- 핵심 주제

const topicSchema = z.object({
  original: z.string().optional(),
  topic: z.string().trim().min(1, '주제 이름을 입력하세요.').max(200),
  subject: z.coerce.number().int().min(0).max(subjects.length - 1),
  summary: z.string().trim().max(1000),
  aliases: z.string().trim().max(1000),
  sortOrder: z.coerce.number().int().min(-1_000_000).max(10_000_000),
});

export async function saveTopic(_: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  await requireAdmin();
  const parsed = topicSchema.safeParse({
    original: form.get('original') || undefined,
    topic: form.get('topic'),
    subject: form.get('subject'),
    summary: form.get('summary') ?? '',
    aliases: form.get('aliases') ?? '',
    sortOrder: form.get('sortOrder') || 0,
  });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const t = parsed.data;
  const db = await getDb();
  const values = { topic: t.topic, subject: t.subject, summary: t.summary, aliases: t.aliases, sortOrder: t.sortOrder };
  if (t.original) {
    if (t.original !== t.topic) {
      const [dup] = await db.select({ t: schema.keyTopics.topic }).from(schema.keyTopics).where(eq(schema.keyTopics.topic, t.topic));
      if (dup) return { error: '같은 이름의 주제가 이미 있습니다.' };
    }
    await db.update(schema.keyTopics).set(values).where(eq(schema.keyTopics.topic, t.original));
    if (t.original !== t.topic) {
      // 이름이 바뀌면 문제의 주제와 사용자 체크 기록도 함께 옮긴다.
      await db.update(schema.questions).set({ topic: t.topic }).where(eq(schema.questions.topic, t.original));
      await db.update(schema.userChecked).set({ topic: t.topic }).where(eq(schema.userChecked.topic, t.original));
    }
    refreshStudy();
    return { ok: '주제를 저장했습니다.' };
  }
  const [dup] = await db.select({ t: schema.keyTopics.topic }).from(schema.keyTopics).where(eq(schema.keyTopics.topic, t.topic));
  if (dup) return { error: '같은 이름의 주제가 이미 있습니다.' };
  await db.insert(schema.keyTopics).values(values);
  refreshStudy();
  return { ok: '새 주제를 추가했습니다.' };
}

export async function deleteTopic(topic: string): Promise<ActionResult> {
  await requireAdmin();
  const db = await getDb();
  await db.delete(schema.keyTopics).where(eq(schema.keyTopics.topic, topic));
  await db.delete(schema.userChecked).where(eq(schema.userChecked.topic, topic));
  refreshStudy();
  return { ok: '주제를 삭제했습니다. (문제에 적힌 주제 이름은 그대로 남습니다.)' };
}
