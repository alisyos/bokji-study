import type { NeonHttpDatabase } from 'drizzle-orm/neon-http';
import * as schema from './schema';

export type DB = NeonHttpDatabase<typeof schema>;

/**
 * DATABASE_URL이 있으면 Neon(서버리스 HTTP)에 연결하고,
 * 없으면 로컬 개발용 PGlite(.pglite 폴더)를 사용한다.
 * 두 드라이버 모두 같은 Drizzle 쿼리 API를 제공한다(트랜잭션은 사용하지 않음).
 */
async function create(): Promise<DB> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const { neon } = await import('@neondatabase/serverless');
    const { drizzle } = await import('drizzle-orm/neon-http');
    return drizzle(neon(url), { schema });
  }
  if (process.env.VERCEL) {
    throw new Error('DATABASE_URL 환경변수가 설정되지 않았습니다. Vercel에서 Neon 데이터베이스를 연결하세요.');
  }
  const { PGlite } = await import('@electric-sql/pglite');
  const { drizzle } = await import('drizzle-orm/pglite');
  const client = new PGlite(process.env.PGLITE_DIR || '.pglite');
  return drizzle(client, { schema }) as unknown as DB;
}

const g = globalThis as unknown as { __bokjiDb?: Promise<DB> };

export function getDb(): Promise<DB> {
  // 개발 서버의 모듈 재로딩에서도 연결을 하나만 유지한다.
  g.__bokjiDb ??= create();
  return g.__bokjiDb;
}

export { schema };
