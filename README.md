# KNG PG Management

A private, mobile-responsive web app for managing the two KNG PG locations. The interface uses KNG lettering and Lucide icons; it does not show photos or decorative images. The PWA layer is intentionally deferred until the website is complete.

## Included

- Owner-only login with an eight-hour HTTP-only session and failed-login throttling.
- Two PG properties, rooms, two beds per room, occupancy, resident records, and individual rent due dates.
- Monthly rent ledger with payment recording.
- Shareable, expiring admission forms with owner review and bed/rent assignment.
- Resident photo and proof uploads. Files are checked, encrypted with AES-256-GCM in the server, and stored in Turso; authenticated downloads are not cached.
- Audit events for key owner actions.
- Daily owner email reminder endpoint and a Vercel cron schedule for 9:00 AM India time.

## Setup

1. Use Node.js 20.9 or newer, then install packages:

   ~~~powershell
   npm install
   ~~~

2. Open .env.local. The project has already created random AUTH_SECRET, DOCUMENTS_ENCRYPTION_KEY, and CRON_SECRET values. Keep them private, and back up the document encryption key securely.

3. Fill in TURSO_AUTH_TOKEN, KNG_OWNER_EMAIL, and KNG_OWNER_PASSWORD in .env.local. Use an owner password with at least 5 characters. The Turso URL is already set to the supplied kng-pgsjaipur database.

4. Apply the committed schema SQL to Turso:

   ~~~powershell
   npm run db:apply-turso
   ~~~

   The current initial schema is in prisma/migrations/20261128153000_init/migration.sql. The migration runner uses the credentials in .env.local and records applied migration names in Turso.

5. Initialize the owner and the two starter property records, then run the site:

   ~~~powershell
   npm run db:seed
   npm run dev
   ~~~

   Open http://localhost:3000. The starter properties are named **KNG PG 1** and **KNG PG 2**; update their names and add rooms from the workspace.

## Database changes

Prisma Client uses the libSQL adapter to read and write the provided Turso database. Prisma CLI schema generation uses a local SQLite URL from .env. After changing prisma/schema.prisma, generate an initial SQL migration with:

~~~powershell
$dir = "prisma/migrations/$(Get-Date -Format yyyyMMddHHmmss)_change_name"
New-Item -ItemType Directory -Force $dir | Out-Null
npx prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script |
  Set-Content "$dir/migration.sql" -Encoding utf8
npm run db:apply-turso
~~~

For incremental migrations, write the SQL against the existing Turso schema and add it in a new, ordered migration directory. Do not reset the remote database.

## Owner rent email reminders

vercel.json schedules GET /api/cron/rent-reminders daily at 03:30 UTC (9:00 AM in India). Set RESEND_API_KEY and a verified REMINDER_FROM_EMAIL to send due-date notices to the seeded owner email. CRON_SECRET protects the endpoint; manual calls must include an Authorization: Bearer header. When hosting somewhere other than Vercel, schedule the same daily request in that host.

The app’s dashboard and rent ledger show due dates without email configuration. Email delivery requires a configured mail provider and a running scheduled host.

## Private files and secrets

- Never commit .env, .env.local, Turso tokens, owner passwords, or encryption keys.
- Do not change DOCUMENTS_ENCRYPTION_KEY after saving identity files. Back up the key; without it stored documents cannot be decrypted.
- Applicant file uploads are limited to a 2 MB photo and a 5 MB proof file.
- Applicant links are bearer links and work once before expiry. Share them only with the intended applicant.
- The production database migration has not been applied yet because the Turso auth token is not present in .env.local.

## Production checklist

Before using real resident data, configure the Turso token, owner login, verified email sender, and a production APP_BASE_URL; apply the migration and seed; deploy behind HTTPS; configure the daily scheduler; and make a restorable Turso backup. This project has not been deployed or connected to a production email sender.
