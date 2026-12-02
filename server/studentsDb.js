// studentsDb.js
import sqlite3 from "sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.join(__dirname, "students.db");
sqlite3.verbose();

export const studentDb = new sqlite3.Database(dbPath);

export function initStudentDb() {
  return new Promise((resolve, reject) => {
    studentDb.run(
      `
      CREATE TABLE IF NOT EXISTS students (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        admission_no TEXT UNIQUE NOT NULL,
        department TEXT,
        degree TEXT,
        specialization TEXT,
        date_of_birth TEXT,
        blood_group TEXT,
        phone_no TEXT,
        email_id TEXT,
        home_address TEXT,
        barcode TEXT UNIQUE,
        image_path TEXT
      )
      `,
      (err) => {
        if (err) {
          reject(err);
        } else {
          console.log("Student database initialized");
          resolve();
        }
      }
    );
  });
}
