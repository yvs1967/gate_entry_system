
import sqlite3 from "sqlite3";
import { open } from "sqlite";
import bcrypt from "bcryptjs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.join(__dirname, "admin.db");

export let adminDb;

export async function initAdminDb() {
  adminDb = await open({
    filename: dbPath,
    driver: sqlite3.Database,
  });

  console.log("Admin database connected:", dbPath);

  await adminDb.exec(`
    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE,
      password TEXT
    )
  `);

  const existing = await adminDb.get(
    "SELECT * FROM admins WHERE username = ?",
    ["admin"]
  );

  if (!existing) {
    const hashed = await bcrypt.hash("admin123", 10);

    await adminDb.run(
      "INSERT INTO admins (username, password) VALUES (?, ?)",
      ["admin", hashed]
    );

    console.log("Default admin created");
  } else {
    const match = await bcrypt.compare(
      "admin123",
      existing.password
    );

    console.log("Admin already exists");
    console.log("Default password matches:", match);
  }
}
