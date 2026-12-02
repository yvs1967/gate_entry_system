import sqlite3 from "sqlite3";
import { open } from "sqlite";

const checkAdmin = async () => {
  const db = await open({
    filename: "./admin.db",
    driver: sqlite3.Database,
  });

  const rows = await db.all("SELECT * FROM admins");
  console.log("Admins in DB:", rows);
};

checkAdmin();
