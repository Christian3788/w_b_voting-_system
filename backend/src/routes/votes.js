const express = require('express');
const { query, pool } = require('../db');
const router = express.Router();

router.post('/submit', async (req, res) => {
  const voterId = req.user.id;
  const { election_id, option_id } = req.body;

  if (!election_id || !option_id) {
    return res.status(400).json({ error: 'Election ID and option ID are required' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const electionCheck = await client.query(
      `SELECT id, status, starts_at, ends_at FROM elections WHERE id = $1 FOR SHARE`,
      [election_id]
    );
    if (electionCheck.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Election not found' });
    }

    const election = electionCheck.rows[0];
    if (!req.user.email_verified) {
      await client.query('ROLLBACK');
      return res.status(403).json({ error: 'Please verify your email before voting' });
    }
    if (election.status !== 'open') {
      await client.query('ROLLBACK');
      return res.status(403).json({ error: 'Election is not open for voting' });
    }
    if (election.starts_at && new Date(election.starts_at) > new Date()) {
      await client.query('ROLLBACK');
      return res.status(403).json({ error: 'Election has not started yet' });
    }
    if (election.ends_at && new Date(election.ends_at) < new Date()) {
      await client.query('ROLLBACK');
      return res.status(403).json({ error: 'Election has already ended' });
    }

    const optionCheck = await client.query(
      'SELECT id FROM poll_options WHERE id = $1 AND election_id = $2',
      [option_id, election_id]
    );
    if (optionCheck.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Option does not belong to this election' });
    }

    const alreadyVoted = await client.query(
      'SELECT id FROM voter_ballots WHERE voter_id = $1 AND election_id = $2',
      [voterId, election_id]
    );
    if (alreadyVoted.rowCount > 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'You have already voted in this election' });
    }

    const ballotResult = await client.query(
      'INSERT INTO ballots (election_id, option_id) VALUES ($1, $2) RETURNING id',
      [election_id, option_id]
    );

    await client.query(
      'INSERT INTO voter_ballots (voter_id, election_id, ballot_id) VALUES ($1, $2, $3)',
      [voterId, election_id, ballotResult.rows[0].id]
    );

    await client.query('COMMIT');
    return res.status(201).json({ message: 'Vote recorded successfully' });
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Duplicate vote attempt detected' });
    }
    console.error('Vote submission error', err);
    return res.status(500).json({ error: 'Failed to record vote' });
  } finally {
    client.release();
  }
});

router.get('/status/:electionId', async (req, res) => {
  const { electionId } = req.params;
  try {
    const statusResult = await query(
      'SELECT id, title, status, starts_at, ends_at FROM elections WHERE id = $1',
      [electionId]
    );
    if (statusResult.rowCount === 0) {
      return res.status(404).json({ error: 'Election not found' });
    }
    const voted = await query(
      'SELECT 1 FROM voter_ballots WHERE voter_id = $1 AND election_id = $2',
      [req.user.id, electionId]
    );
    return res.json({ election: statusResult.rows[0], hasVoted: voted.rowCount > 0 });
  } catch (err) {
    console.error('Vote status error', err);
    return res.status(500).json({ error: 'Failed to load vote status' });
  }
});

module.exports = router;
