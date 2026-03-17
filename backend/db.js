const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, 'expenses.db');

const db = new Database(DB_PATH);

db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS expenses (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    description TEXT    NOT NULL,
    amount      REAL    NOT NULL CHECK(amount > 0),
    category    TEXT    NOT NULL,
    date        TEXT    NOT NULL,
    created_at  TEXT    DEFAULT (datetime('now'))
  );
`);

module.exports = db;
