const Database = require('better-sqlite3');

module.exports = (dbPath) => {
  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  return db;
};
