/** drizzle/ 폴더의 SQL 마이그레이션을 적용한다. (Neon 또는 로컬 PGlite) */
async function main() {
  const migrationsFolder = 'drizzle';
  if (process.env.DATABASE_URL) {
    const { neon } = await import('@neondatabase/serverless');
    const { drizzle } = await import('drizzle-orm/neon-http');
    const { migrate } = await import('drizzle-orm/neon-http/migrator');
    await migrate(drizzle(neon(process.env.DATABASE_URL)), { migrationsFolder });
  } else {
    const { PGlite } = await import('@electric-sql/pglite');
    const { drizzle } = await import('drizzle-orm/pglite');
    const { migrate } = await import('drizzle-orm/pglite/migrator');
    const client = new PGlite(process.env.PGLITE_DIR || '.pglite');
    await migrate(drizzle(client), { migrationsFolder });
    await client.close();
  }
  console.log('마이그레이션 완료');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
