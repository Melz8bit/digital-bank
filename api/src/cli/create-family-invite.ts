// Prints a one-time invite link for a brand-new family. This is how the very first account
// gets made on an empty database (after that, admins can make these in Settings).
//   dev:  npm run invite:family -w api -- "for Grandma"
//   Pi:   docker compose --env-file .env.production exec api node dist/create-family-invite.js "for Grandma"
import { createFamilyInvite } from '../services/inviteService';

const WEB_URL = process.env.PUBLIC_WEB_URL ?? 'https://bank.8bitcode.net';
const note = process.argv.slice(2).join(' ').trim() || undefined;

createFamilyInvite(null, note)
  .then((invite) => {
    const pretty = `${invite.code.slice(0, 4)}-${invite.code.slice(4)}`;
    console.log(`New-family invite ${pretty}, valid until ${invite.expiresAt.toISOString()}`);
    console.log(`${WEB_URL}/join?code=${invite.code}`);
    process.exit(0);
  })
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });
