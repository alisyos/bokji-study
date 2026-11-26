'use server';

import { AuthError } from 'next-auth';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { signIn, signOut } from '@/auth';
import { getDb, schema } from '@/db';
import { requireUser } from '@/lib/session';

export type FormState = { error?: string; ok?: string } | undefined;

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const next = String(form.get('next') || '/');
  try {
    await signIn('credentials', {
      email: form.get('email'),
      password: form.get('password'),
      redirectTo: next.startsWith('/') && !next.startsWith('//') ? next : '/',
    });
  } catch (e) {
    if (e instanceof AuthError) return { error: '이메일 또는 비밀번호가 올바르지 않습니다.' };
    throw e; // 로그인 성공 시의 redirect
  }
}

export async function logout() {
  await signOut({ redirectTo: '/login' });
}

const passwordSchema = z.string().min(8, '비밀번호는 8자 이상이어야 합니다.').max(100);

export async function changePassword(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const current = String(form.get('current') || '');
  const next = passwordSchema.safeParse(String(form.get('next') || ''));
  if (!next.success) return { error: next.error.issues[0].message };
  if (next.data !== form.get('confirm')) return { error: '새 비밀번호 확인이 일치하지 않습니다.' };
  const db = await getDb();
  const [row] = await db.select().from(schema.users).where(eq(schema.users.id, user.id));
  if (!row || !(await bcrypt.compare(current, row.passwordHash))) return { error: '현재 비밀번호가 올바르지 않습니다.' };
  await db.update(schema.users).set({ passwordHash: await bcrypt.hash(next.data, 10) }).where(eq(schema.users.id, user.id));
  return { ok: '비밀번호를 변경했습니다.' };
}
