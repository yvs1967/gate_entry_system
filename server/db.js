import sqlite3 from "sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.join(__dirname, "gate.db");
sqlite3.verbose();

export const db = new sqlite3.Database(dbPath);

export function initDb() {
  db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT CHECK(type IN ('person')) NOT NULL DEFAULT 'person',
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
      photo_path TEXT,
      vehicle_photo_path TEXT,
      entry_time TEXT NOT NULL,
      exit_time TEXT,
      notes TEXT
    );`);

    db.run(`CREATE INDEX IF NOT EXISTS idx_entries_name ON entries(name);`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_entries_entry_time ON entries(entry_time);`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_entries_vehicle_number ON entries(vehicle_number);`);
  });
}