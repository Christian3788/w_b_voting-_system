-- Voting System Schema for PostgreSQL
-- Users, Elections, Poll Options, Anonymous Ballots, and Vote Tracking

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Registered users, including voters and admins
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name TEXT,
  voter_id TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL DEFAULT 'voter',
  email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Election / Poll definition
CREATE TABLE elections (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'draft',
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Options or candidates for each poll
CREATE TABLE poll_options (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  election_id UUID NOT NULL REFERENCES elections(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  description TEXT,
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Anonymous ballot records (decoupled from voter identity)
CREATE TABLE ballots (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  election_id UUID NOT NULL REFERENCES elections(id) ON DELETE CASCADE,
  option_id UUID NOT NULL REFERENCES poll_options(id) ON DELETE CASCADE,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Voter-to-ballot mapping for duplicate-prevention and auditability
--    This table records which voter cast which ballot, but the ballot itself
--    contains no voter identifier beyond this mapping.
CREATE TABLE voter_ballots (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  voter_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  election_id UUID NOT NULL REFERENCES elections(id) ON DELETE CASCADE,
  ballot_id UUID NOT NULL REFERENCES ballots(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT one_vote_per_election UNIQUE (voter_id, election_id)
);

-- 6. Admin action audit log (optional but recommended)
CREATE TABLE admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  admin_id UUID NOT NULL REFERENCES users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for fast lookups
CREATE INDEX idx_elections_status ON elections(status);
CREATE INDEX idx_poll_options_election ON poll_options(election_id);
CREATE INDEX idx_ballots_election ON ballots(election_id);
CREATE INDEX idx_voter_ballots_voter ON voter_ballots(voter_id);
CREATE INDEX idx_voter_ballots_election ON voter_ballots(election_id);
