import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';

async function runMigrations() {
  console.log('Running migrations...');
  const pglite = new PGlite('./pgdata');
  const db = drizzle(pglite);

  await migrate(db, { migrationsFolder: './drizzle' });
  console.log('Migrations complete.');

  await pglite.close();
  process.exit(0);
}

runMigrations().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
