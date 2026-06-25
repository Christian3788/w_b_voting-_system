const express = require('express');
const bcrypt = require('bcrypt');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const { query } = require('../db');
const { jwtSecret, jwtExpiresIn, emailVerificationRequired, sendVerificationOnRegister } = require('../config');
const { sendVerificationEmail } = require('../email');

const router = express.Router();

async function createUniqueVoterId() {
  while (true) {
    const candidate = `VTR-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
    const existing = await query('SELECT id FROM users WHERE voter_id = $1', [candidate]);
    if (existing.rowCount === 0) {
      return candidate;
    }
  }
}

async function generateVerificationToken(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  await query(
    'INSERT INTO email_verification_tokens (user_id, token, expires_at, used) VALUES ($1, $2, $3, $4)',
    [userId, token, expiresAt, false]
  );
  return token;
}

router.post(
  '/register',
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 8 }),
  body('full_name').trim().notEmpty(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password, full_name } = req.body;

    try {
      const existing = await query('SELECT id FROM users WHERE email = $1', [email]);
      if (existing.rowCount > 0) {
        return res.status(409).json({ error: 'Email already registered' });
      }

      const passwordHash = await bcrypt.hash(password, 12);
      const voterId = await createUniqueVoterId();

      const result = await query(
        'INSERT INTO users (email, password_hash, full_name, voter_id, role, email_verified) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, email, full_name, voter_id, role, email_verified',
        [email, passwordHash, full_name, voterId, 'voter', !emailVerificationRequired]
      );

      const user = result.rows[0];
      let response = { user };

      if (emailVerificationRequired || sendVerificationOnRegister) {
        const verificationToken = await generateVerificationToken(user.id);
        await sendVerificationEmail(user.email, verificationToken);
        response.message = 'Verification email sent. Please check your inbox.';
      }

      if (!emailVerificationRequired) {
        response.token = jwt.sign({ userId: user.id, role: user.role }, jwtSecret, { expiresIn: jwtExpiresIn });
      }

      return res.status(201).json(response);
    } catch (err) {
      console.error('Register error', err);
      return res.status(500).json({ error: 'Registration failed' });
    }
  }
);

router.post(
  '/login',
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;
    try {
      const userResult = await query('SELECT id, password_hash, email, full_name, voter_id, role, email_verified FROM users WHERE email = $1', [email]);
      if (userResult.rowCount === 0) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const user = userResult.rows[0];
      const passwordMatch = await bcrypt.compare(password, user.password_hash);
      if (!passwordMatch) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const token = jwt.sign({ userId: user.id, role: user.role }, jwtSecret, { expiresIn: jwtExpiresIn });
      delete user.password_hash;
      return res.json({ user, token });
    } catch (err) {
      console.error('Login error', err);
      return res.status(500).json({ error: 'Login failed' });
    }
  }
);

router.post(
  '/send-verification',
  body('email').isEmail().normalizeEmail(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email } = req.body;
    try {
      const userResult = await query('SELECT id, email_verified FROM users WHERE email = $1', [email]);
      if (userResult.rowCount === 0) {
        return res.status(404).json({ error: 'User not found' });
      }

      const user = userResult.rows[0];
      if (user.email_verified) {
        return res.json({ message: 'Email is already verified.' });
      }

      const token = await generateVerificationToken(user.id);
      await sendVerificationEmail(email, token);
      return res.json({ message: 'Verification email sent.' });
    } catch (err) {
      console.error('Send verification email error', err);
      return res.status(500).json({ error: 'Unable to send verification email' });
    }
  }
);

router.post(
  '/verify-email',
  body('token').notEmpty(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { token } = req.body;
    try {
      const tokenResult = await query(
        'SELECT id, user_id, expires_at, used FROM email_verification_tokens WHERE token = $1',
        [token]
      );
      if (tokenResult.rowCount === 0) {
        return res.status(404).json({ error: 'Invalid verification token' });
      }

      const tokenRow = tokenResult.rows[0];
      if (tokenRow.used) {
        return res.status(400).json({ error: 'Verification token has already been used' });
      }
      if (new Date(tokenRow.expires_at) < new Date()) {
        return res.status(400).json({ error: 'Verification token has expired' });
      }

      await query('UPDATE users SET email_verified = true WHERE id = $1', [tokenRow.user_id]);
      await query('UPDATE email_verification_tokens SET used = true WHERE id = $1', [tokenRow.id]);

      return res.json({ message: 'Email verified successfully' });
    } catch (err) {
      console.error('Verify email error', err);
      return res.status(500).json({ error: 'Unable to verify email' });
    }
  }
);

router.get('/me', async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: 'Missing authorization header' });
  const token = authHeader.split(' ')[1];

  try {
    const payload = jwt.verify(token, jwtSecret);
    const userResult = await query('SELECT id, email, full_name, voter_id, role, email_verified FROM users WHERE id = $1', [payload.userId]);
    if (userResult.rowCount === 0) {
      return res.status(401).json({ error: 'User not found' });
    }
    return res.json({ user: userResult.rows[0] });
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
});

module.exports = router;
