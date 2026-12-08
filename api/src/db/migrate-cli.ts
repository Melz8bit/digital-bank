// Applies migrations without starting the server: `npm run db:migrate -w api`.
// Kept out of migrate.ts so the bundled server never mistakes itself for this script.
import { runMigrations } from './migrate';

runMigrations()
  .then(() => {
    console.log('migrations applied');
    process.exit(0);
  })
  .catch((err) => {
    console.error('migration failed', err);
    process.exit(1);
  });
