
import "dotenv/config";
import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";

import studentsRouter from "./students.routes.js";
import entriesRouter from "./entries.routes.js";
import adminRouter from "./admin.routes.js";

import { db, initDb } from "./db.js";
import { studentDb, initStudentDb } from "./studentsDb.js";
import { adminDb, initAdminDb } from "./adminDb.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 4000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Mount API routes
app.use("/api/entries", entriesRouter);
app.use("/api/students", studentsRouter);
app.use("/api/admin", adminRouter);

// Health-check endpoint
app.get("/api/health", (req, res) => {
  res.json({ ok: true });
});

// Initialize databases before starting the server
async function startServer() {
  try {
    await initDb();
    await initStudentDb();
    await initAdminDb();

    console.log("All databases initialized successfully");

    app.listen(PORT, () => {
      console.log(`Server listening on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("Database initialization failed:", err);
    process.exit(1);
  }
}

startServer();

// Graceful shutdown
let isShuttingDown = false;

async function shutdown() {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log("Closing databases...");

  const databases = [adminDb, studentDb, db];

  await Promise.all(
    databases.map(
      (database) =>
        new Promise((resolve) => {
          if (!database) return resolve();

          database.close((err) => {
            if (err) {
              console.error("Error closing database:", err);
            }
            resolve();
          });
        })
    )
  );

  console.log("Databases closed.");
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
