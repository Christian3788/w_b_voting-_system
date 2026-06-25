# w_b_voting-_system

Secure voting system with a React/Tailwind frontend and Node.js/Express backend.

## Structure

- `backend/` — Express API, PostgreSQL schema, authentication, poll and voting endpoints
- `frontend/` — React + Vite + Tailwind UI for voters and administrators
- `db/schema.sql` — PostgreSQL schema for users, elections, anonymous ballots, and vote mapping

## Setup

1. Create a PostgreSQL database and run `db/schema.sql`.
2. Backend:
   - `cd backend`
   - `npm install`
   - copy `.env.example` to `.env` and update database settings
   - `npm run dev`
3. Frontend:
   - `cd frontend`
   - `npm install`
   - `npm run dev`

## Notes

- Backend proxies frontend requests from `http://localhost:3000` to `http://localhost:4000`
- Ballot records are decoupled from voter identities through the `ballots` and `voter_ballots` tables
- Admin users must have `role = 'admin'` in the `users` table

## Admin bootstrap script

Run from the backend directory:

```bash
cd backend
npm install
npm run create-admin -- --email admin@example.com --password strongpassword --name "Admin User"
```

This will create an administrator account with email verification enabled by default.

## Optional email verification flow

The backend supports optional verification via:

- `POST /api/auth/send-verification` with `{ email }`
- `POST /api/auth/verify-email` with `{ token }`

When enabled, voters must verify their email address before casting a ballot.

## Simple deployment guide

1. Configure production environment variables in `backend/.env`:
   - `DATABASE_URL`
   - `JWT_SECRET`
   - `APP_ORIGIN`
   - optional email settings: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`

2. Start the backend server:

```bash
cd backend
npm install
npm start
```

3. Build and serve the frontend:

```bash
cd frontend
npm install
npm run build
```

For development, run the frontend locally with Vite:

```bash
cd frontend
npm run dev
```

4. In production, serve the frontend `dist/` output with a static web server or host it with any CDN-capable service. Ensure `APP_ORIGIN` matches the frontend host.

5. Create an admin account and open elections as needed.
