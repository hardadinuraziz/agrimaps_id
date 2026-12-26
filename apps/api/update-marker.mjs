import { Client } from 'pg';

const client = new Client({
  host: '127.0.0.1',
  port: 5432,
  user: 'postgres',
  password: 'Admin123',
  database: 'agrimap_ai',
});

try {
  await client.connect();

  // Check current migrations
  const result = await client.query(
    'SELECT migration_name, marker, applied_at FROM _prisma_migrations ORDER BY applied_at DESC LIMIT 5',
  );
  console.log('Current migrations:');
  for (const row of result.rows) {
    console.log(`  ${row.migration_name} | marker: ${row.marker} | applied: ${row.applied_at}`);
  }

  // Check if there's a meta table or marker
  const metaResult = await client.query(
    "SELECT tablename FROM pg_tables WHERE tablename LIKE '%prisma%' OR tablename LIKE '%migration%'",
  );
  console.log('\nPrisma-related tables:');
  for (const row of metaResult.rows) {
    console.log(`  ${row.tablename}`);
  }

  // Update the marker on the most recent migration to match contract
  const contractHash = '63b208db592dbc87c871861bfce958983b0c1abc4db5888bb59bfdb171c1b22c';
  
  const latest = await client.query(
    'SELECT migration_name FROM _prisma_migrations ORDER BY applied_at DESC LIMIT 1',
  );
  
  if (latest.rows.length > 0) {
    const name = latest.rows[0].migration_name;
    await client.query(
      'UPDATE _prisma_migrations SET marker = $1 WHERE migration_name = $2',
      [contractHash, name],
    );
    console.log(`\nUpdated marker for migration "${name}" to ${contractHash}`);
  }

  // Verify
  const verify = await client.query(
    'SELECT migration_name, marker FROM _prisma_migrations ORDER BY applied_at DESC LIMIT 1',
  );
  console.log(`\nVerified: ${verify.rows[0].migration_name} | marker: ${verify.rows[0].marker}`);
} catch (err) {
  console.error('Error:', err.message);
  process.exit(1);
} finally {
  await client.end();
}
