
// server/db.js

import sqlite3 from "sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.join(__dirname, "gate.db");

sqlite3.verbose();

export const db = new sqlite3.Database(dbPath);

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve(this);
    });
  });
}

function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

export async function initDb() {
  await run(`
    CREATE TABLE IF NOT EXISTS entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT CHECK(type IN ('person')) NOT NULL DEFAULT 'person',
      person_category TEXT DEFAULT 'Visitor',
      student_id INTEGER,
      admission_no TEXT,
      barcode TEXT,
      name TEXT NOT NULL,
      destination TEXT,
      purpose TEXT,
      gate TEXT,
      host_name TEXT,
      department TEXT,
      is_existing_vehicle INTEGER DEFAULT 0,
      vehicle_number TEXT,
      vehicle_make TEXT,
      vehicle_color TEXT,
      vehicle_type TEXT,
      photo_path TEXT,
      vehicle_photo_path TEXT,
      entry_time TEXT NOT NULL,
      exit_time TEXT,
      notes TEXT
    )
  `);

  // Migrate existing databases safely.
  const columns = await all("PRAGMA table_info(entries)");
  const existingColumns = new Set(columns.map((column) => column.name));

  const newColumns = {
    person_category: "TEXT DEFAULT 'Visitor'",
    student_id: "INTEGER",
    admission_no: "TEXT",
    barcode: "TEXT",
    vehicle_type: "TEXT",
  };

  for (const [column, definition] of Object.entries(newColumns)) {
    if (!existingColumns.has(column)) {
      await run(`ALTER TABLE entries ADD COLUMN ${column} ${definition}`);
    }
  }

  await run(`
    CREATE INDEX IF NOT EXISTS idx_entries_name
    ON entries(name)
  `);

  await run(`
    CREATE INDEX IF NOT EXISTS idx_entries_entry_time
    ON entries(entry_time)
  `);

  await run(`
    CREATE INDEX IF NOT EXISTS idx_entries_vehicle_number
    ON entries(vehicle_number)
  `);

  await run(`
    CREATE INDEX IF NOT EXISTS idx_entries_barcode
    ON entries(barcode)
  `);

  console.log("Gate database initialized successfully.");
}
