const express = require('express');
const router  = express.Router();
const db      = require('../db');

// GET /api/expenses  – list all (optionally filter by year or month)
// Query params: ?year=2026  OR  ?year=2026&month=03
router.get('/', (req, res) => {
  const { year, month } = req.query;
  let query  = 'SELECT * FROM expenses';
  const params = [];

  if (year && month) {
    query += " WHERE strftime('%Y', date) = ? AND strftime('%m', date) = ?";
    params.push(String(year), String(month).padStart(2, '0'));
  } else if (year) {
    query += " WHERE strftime('%Y', date) = ?";
    params.push(String(year));
  }

  query += ' ORDER BY date DESC';

  const stmt = db.prepare(query);
  const rows = params.length ? stmt.all(...params) : stmt.all();
  res.json(rows);
});

// GET /api/expenses/summary – aggregated totals per category
// Query params same as above
router.get('/summary', (req, res) => {
  const { year, month } = req.query;
  let where  = '';
  const params = [];

  if (year && month) {
    where = " WHERE strftime('%Y', date) = ? AND strftime('%m', date) = ?";
    params.push(String(year), String(month).padStart(2, '0'));
  } else if (year) {
    where = " WHERE strftime('%Y', date) = ?";
    params.push(String(year));
  }

  const query = `
    SELECT category, ROUND(SUM(amount), 2) AS total
    FROM expenses
    ${where}
    GROUP BY category
    ORDER BY total DESC
  `;
  const stmt = db.prepare(query);
  const rows = params.length ? stmt.all(...params) : stmt.all();
  res.json(rows);
});

// GET /api/expenses/years – distinct years present in DB
router.get('/years', (_req, res) => {
  const rows = db.prepare(
    "SELECT DISTINCT strftime('%Y', date) AS year FROM expenses ORDER BY year DESC"
  ).all();
  res.json(rows.map(r => r.year));
});

// POST /api/expenses – add a new expense
router.post('/', (req, res) => {
  const { description, amount, category, date } = req.body;

  if (!description || !amount || !category || !date) {
    return res.status(400).json({ error: 'All fields are required.' });
  }
  if (typeof amount !== 'number' || amount <= 0) {
    return res.status(400).json({ error: 'Amount must be a positive number.' });
  }

  const stmt   = db.prepare('INSERT INTO expenses (description, amount, category, date) VALUES (?, ?, ?, ?)');
  const result = stmt.run(description.trim(), amount, category.trim(), date);
  const row    = db.prepare('SELECT * FROM expenses WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(row);
});

// DELETE /api/expenses/:id
router.delete('/:id', (req, res) => {
  const { id } = req.params;
  if (!Number.isInteger(Number(id))) {
    return res.status(400).json({ error: 'Invalid ID.' });
  }
  const result = db.prepare('DELETE FROM expenses WHERE id = ?').run(Number(id));
  if (result.changes === 0) return res.status(404).json({ error: 'Not found.' });
  res.json({ success: true });
});

module.exports = router;
