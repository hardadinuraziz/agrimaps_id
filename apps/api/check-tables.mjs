import { Pool } from 'pg';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function main() {
  const result = await pool.query(
    "SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename;"
  );
  console.log(result.rows.map((r) => r.tablename).join('\n'));
  await pool.end();
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
