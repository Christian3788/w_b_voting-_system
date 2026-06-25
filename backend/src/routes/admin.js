const express = require('express');
const { body, validationResult } = require('express-validator');
const { query } = require('../db');
const { requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(requireRole('admin'));

router.get('/elections', async (_req, res) => {
  try {
    const result = await query(
      `SELECT e.id, e.title, e.description, e.status, e.starts_at, e.ends_at, u.email AS created_by
         FROM elections e
         LEFT JOIN users u ON u.id = e.created_by
        ORDER BY e.created_at DESC`
    );
    return res.json({ elections: result.rows });
  } catch (err) {
    console.error('Admin fetch elections error', err);
    return res.status(500).json({ error: 'Unable to load elections' });
  }
});

router.post(
  '/elections',
  body('title').trim().notEmpty(),
  body('description').trim().optional(),
  body('starts_at').optional().isISO8601(),
  body('ends_at').optional().isISO8601(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { title, description, starts_at, ends_at } = req.body;
    try {
      const result = await query(
        'INSERT INTO elections (title, description, status, starts_at, ends_at, created_by) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
        [title, description || '', 'draft', starts_at || null, ends_at || null, req.user.id]
      );
      return res.status(201).json({ election: result.rows[0] });
    } catch (err) {
      console.error('Create election error', err);
      return res.status(500).json({ error: 'Unable to create election' });
    }
  }
);

router.put(
  '/elections/:id/status',
  body('status').isIn(['draft', 'open', 'closed']),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const { status } = req.body;
    try {
      const result = await query(
        'UPDATE elections SET status = $1 WHERE id = $2 RETURNING *',
        [status, id]
      );
      if (result.rowCount === 0) {
        return res.status(404).json({ error: 'Election not found' });
      }
      return res.json({ election: result.rows[0] });
    } catch (err) {
      console.error('Update election status error', err);
      return res.status(500).json({ error: 'Unable to update status' });
    }
  }
);

router.post(
  '/elections/:id/options',
  body('label').trim().notEmpty(),
  body('description').trim().optional(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const { label, description } = req.body;
    try {
      const electionExists = await query('SELECT 1 FROM elections WHERE id = $1', [id]);
      if (electionExists.rowCount === 0) {
        return res.status(404).json({ error: 'Election not found' });
      }

      const result = await query(
        'INSERT INTO poll_options (election_id, label, description) VALUES ($1, $2, $3) RETURNING *',
        [id, label, description || '']
      );
      return res.status(201).json({ option: result.rows[0] });
    } catch (err) {
      console.error('Create option error', err);
      return res.status(500).json({ error: 'Unable to add option' });
    }
  }
);

router.get('/analytics/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const result = await query(
      `SELECT o.id AS option_id, o.label, o.description, COUNT(b.id) AS vote_count
         FROM poll_options o
         LEFT JOIN ballots b ON b.option_id = o.id
        WHERE o.election_id = $1
        GROUP BY o.id
        ORDER BY vote_count DESC`,
      [id]
    );

    return res.json({ results: result.rows });
  } catch (err) {
    console.error('Admin analytics error', err);
    return res.status(500).json({ error: 'Unable to load analytics' });
  }
});

module.exports = router;
