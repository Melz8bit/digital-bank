import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { db } from './client';

// Relative to the working directory: the api folder in dev, /app in the Docker image.
const MIGRATIONS_FOLDER = process.env.MIGRATIONS_FOLDER ?? './src/db/migrations';

export async function runMigrations() {
  await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
}
