/**
 * 기존 정적 사이트(legacy/questions.js, legacy/past.js)의 문제를 DB로 옮기고 첫 관리자 계정을 만든다.
 *
 *   npm run db:seed            # 없는 문항만 추가 (관리자가 수정한 문항은 유지)
 *   npm run db:seed -- --force # 기존 문항을 원본 값으로 덮어씀
 */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import bcrypt from 'bcryptjs';
import { count, eq, sql } from 'drizzle-orm';
import { getDb, schema } from '../src/db';

type LegacyQuestion = {
  id: string;
  type: 'past' | 'practice';
  subject: number;
  year?: number;
  period?: number;
  number?: number;
  topic?: string;
  prompt: string;
  options: string[];
  answers: number[];
  explain?: string;
  concept?: string;
  media?: string[];
  visualRequired?: boolean;
};

function loadLegacy() {
  const context = vm.createContext({});
  for (const file of ['legacy/questions.js', 'legacy/past.js']) {
    vm.runInContext(readFileSync(file, 'utf8'), context, { filename: file });
  }
  // 최상위 const 선언은 같은 컨텍스트의 이후 스크립트에서 보인다.
  return vm.runInContext('({subjects, keyTopics, practice, pastQuestions})', context) as {
    subjects: string[];
    keyTopics: [string, number, string, string][];
    practice: LegacyQuestion[];
    pastQuestions: LegacyQuestion[];
  };
}

function chunk<T>(arr: T[], size: number) {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

async function main() {
  const force = process.argv.includes('--force');
  const legacy = loadLegacy();
  // 기존 app.js:22 의 출제 순서를 그대로 유지한다.
  const qa = [...legacy.practice.slice(0, 8), ...legacy.pastQuestions, ...legacy.practice.slice(8)];
  const db = await getDb();

  const rows = qa.map((q, i) => ({
    id: q.id,
    type: q.type,
    subject: q.subject,
    year: q.year ?? null,
    period: q.period ?? null,
    number: q.number ?? null,
    topic: q.topic ?? null,
    prompt: q.prompt,
    options: q.options,
    answers: q.answers,
    explain: q.explain ?? null,
    concept: q.concept ?? null,
    media: (q.media ?? []).map((m) => (m.startsWith('/') || m.startsWith('http') ? m : '/' + m)),
    visualRequired: Boolean(q.visualRequired),
    sortOrder: (i + 1) * 10,
    active: true,
  }));

  for (const part of chunk(rows, 100)) {
    const insert = db.insert(schema.questions).values(part);
    if (force) {
      await insert.onConflictDoUpdate({
        target: schema.questions.id,
        set: {
          type: sql`excluded.type`,
          subject: sql`excluded.subject`,
          year: sql`excluded.year`,
          period: sql`excluded.period`,
          number: sql`excluded.number`,
          topic: sql`excluded.topic`,
          prompt: sql`excluded.prompt`,
          options: sql`excluded.options`,
          answers: sql`excluded.answers`,
          explain: sql`excluded.explain`,
          concept: sql`excluded.concept`,
          media: sql`excluded.media`,
          visualRequired: sql`excluded.visual_required`,
          sortOrder: sql`excluded.sort_order`,
          active: sql`true`,
          updatedAt: sql`now()`,
        },
      });
    } else {
      await insert.onConflictDoNothing();
    }
  }

  const topics = legacy.keyTopics.map(([topic, subject, summary, aliases], i) => ({
    topic,
    subject,
    summary,
    aliases,
    sortOrder: (i + 1) * 10,
  }));
  const topicInsert = db.insert(schema.keyTopics).values(topics);
  if (force) {
    await topicInsert.onConflictDoUpdate({
      target: schema.keyTopics.topic,
      set: {
        subject: sql`excluded.subject`,
        summary: sql`excluded.summary`,
        aliases: sql`excluded.aliases`,
        sortOrder: sql`excluded.sort_order`,
      },
    });
  } else {
    await topicInsert.onConflictDoNothing();
  }

  // 첫 관리자 계정
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (email && password) {
    const [existing] = await db.select().from(schema.users).where(eq(schema.users.email, email));
    if (existing) {
      console.log(`관리자 계정 ${email} 은(는) 이미 있습니다. 건너뜁니다.`);
    } else {
      await db.insert(schema.users).values({
        email,
        name: process.env.ADMIN_NAME || '관리자',
        passwordHash: await bcrypt.hash(password, 10),
        role: 'admin',
      });
      console.log(`관리자 계정 ${email} 을(를) 만들었습니다.`);
    }
  } else {
    console.log('ADMIN_EMAIL / ADMIN_PASSWORD 가 없어 관리자 계정을 만들지 않았습니다.');
  }

  // 검증: 문항 수와 계산값 일치 여부
  const counts = await db
    .select({ type: schema.questions.type, n: count() })
    .from(schema.questions)
    .groupBy(schema.questions.type);
  const [topicCount] = await db.select({ n: count() }).from(schema.keyTopics);
  console.log('문항 수:', Object.fromEntries(counts.map((c) => [c.type, c.n])), '/ 핵심 주제:', topicCount.n);

  const stored = new Map((await db.select().from(schema.questions)).map((q) => [q.id, q]));
  let mismatch = 0;
  for (const r of rows) {
    const s = stored.get(r.id);
    if (!s || s.topic !== r.topic || s.explain !== r.explain || s.concept !== r.concept || JSON.stringify(s.answers) !== JSON.stringify(r.answers)) {
      mismatch++;
      if (mismatch <= 5) console.log('  원본과 다른 문항:', r.id);
    }
  }
  console.log(mismatch ? `원본과 다른 문항 ${mismatch}개 (관리자 수정분이면 정상, 덮어쓰려면 --force)` : `원본 ${rows.length}문항과 모두 일치합니다.`);
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
