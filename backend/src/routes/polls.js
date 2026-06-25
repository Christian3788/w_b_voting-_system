const express = require('express');
const { query } = require('../db');
const router = express.Router();

router.get('/active', async (req, res) => {
  try {
    const polls = await query(
      `SELECT e.id, e.title, e.description, e.status, e.starts_at, e.ends_at,
              json_agg(json_build_object('id', o.id, 'label', o.label, 'description', o.description, 'display_order', o.display_order)) AS options
         FROM elections e
         LEFT JOIN poll_options o ON o.election_id = e.id
        WHERE e.status = 'open'
          AND (e.starts_at IS NULL OR e.starts_at <= NOW())
          AND (e.ends_at IS NULL OR e.ends_at >= NOW())
        GROUP BY e.id
        ORDER BY e.created_at DESC`);

    return res.json({ polls: polls.rows });
  } catch (err) {
    console.error('Fetch active polls error', err);
    return res.status(500).json({ error: 'Failed to load active polls' });
  }
});

router.get('/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const pollResult = await query(
      `SELECT e.id, e.title, e.description, e.status, e.starts_at, e.ends_at,
              json_agg(json_build_object('id', o.id, 'label', o.label, 'description', o.description, 'display_order', o.display_order)) AS options
         FROM elections e
         LEFT JOIN poll_options o ON o.election_id = e.id
        WHERE e.id = $1
        GROUP BY e.id`,
      [id]
    );

    if (pollResult.rowCount === 0) {
      return res.status(404).json({ error: 'Poll not found' });
    }

    return res.json({ poll: pollResult.rows[0] });
  } catch (err) {
    console.error('Fetch poll error', err);
    return res.status(500).json({ error: 'Failed to load poll' });
  }
});

module.exports = router;
