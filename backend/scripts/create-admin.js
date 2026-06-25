const path = require('path');
const dotenv = require('dotenv');
const bcrypt = require('bcrypt');
const { query } = require('../src/db');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

function parseArgs() {
  const args = process.argv.slice(2);
  const parsed = {};
  for (let i = 0; i < args.length; i += 2) {
    const key = args[i];
    const value = args[i + 1];
    if (key && value) {
      parsed[key.replace(/^--/, '')] = value;
    }
  }
  return parsed;
}

async function createUniqueVoterId() {
  while (true) {
    const candidate = `ADM-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
    const existing = await query('SELECT id FROM users WHERE voter_id = $1', [candidate]);
    if (existing.rowCount === 0) {
      return candidate;
    }
  }
}

async function main() {
  const { email, password, name } = parseArgs();
  if (!email || !password || !name) {
    console.error('Usage: node scripts/create-admin.js --email admin@example.com --password secret --name "Admin User"');
    process.exit(1);
  }

  try {
    const existing = await query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rowCount > 0) {
      console.error('An account with this email already exists.');
      process.exit(1);
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const voterId = await createUniqueVoterId();

    const result = await query(
      'INSERT INTO users (email, password_hash, full_name, voter_id, role, email_verified) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id',
      [email, passwordHash, name, voterId, 'admin', true]
    );

    console.log('Admin account created:', { id: result.rows[0].id, email, voter_id: voterId });
    process.exit(0);
  } catch (err) {
    console.error('Failed to create admin account:', err);
    process.exit(1);
  }
}

main();
