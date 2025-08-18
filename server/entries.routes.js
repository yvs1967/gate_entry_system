import express from "express";
import multer from "multer";
import fs from "fs";
import path from "path";
import { db } from "./db.js";

const router = express.Router();

// Ensure upload directory exists
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(process.cwd(), "server", "uploads");
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ts = Date.now();
    const ext = path.extname(file.originalname || "").toLowerCase();
    cb(null, `${ts}-${Math.random().toString(36).slice(2)}${ext}`);
  },
});

const upload = multer({ storage });

/**
 * Create a new entry (always a "person").
 * If person has a vehicle, vehicle details & vehicle photo can be added.
 */
router.post(
  "/",
  upload.fields([
    { name: "photo", maxCount: 1 },
    { name: "vehiclePhoto", maxCount: 1 },
  ]),
  (req, res) => {
    const body = req.body || {};
    const photo_path = req.files?.photo?.[0]?.filename || null;
    const vehicle_photo_path = req.files?.vehiclePhoto?.[0]?.filename || null;

    const payload = {
      type: "person", // always person
      name: body.name,
      destination: body.destination || null,
      purpose: body.purpose || null,
      gate: body.gate || null,
      host_name: body.host_name || null,
      department: body.department || null,
      is_existing_vehicle: body.is_existing_vehicle ? 1 : 0,
      vehicle_number: body.vehicle_number || null,
      vehicle_make: body.vehicle_make || null,
      vehicle_color: body.vehicle_color || null,
      photo_path,
      vehicle_photo_path,
      entry_time: new Date().toISOString(),
      exit_time: null,
      notes: body.notes || null,
    };

    if (!payload.name) {
      return res.status(400).json({ error: "name is required" });
    }

    const stmt = `INSERT INTO entries (
      type, name, destination, purpose, gate, host_name, department,
      is_existing_vehicle, vehicle_number, vehicle_make, vehicle_color,
      photo_path, vehicle_photo_path, entry_time, exit_time, notes
    ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`;

    const params = [
      payload.type,
      payload.name,
      payload.destination,
      payload.purpose,
      payload.gate,
      payload.host_name,
      payload.department,
      payload.is_existing_vehicle,
      payload.vehicle_number,
      payload.vehicle_make,
      payload.vehicle_color,
      payload.photo_path,
      payload.vehicle_photo_path,
      payload.entry_time,
      payload.exit_time,
      payload.notes,
    ];

    db.run(stmt, params, function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.status(201).json({ id: this.lastID, ...payload });
    });
  }
);

// List entries
router.get("/", (req, res) => {
  db.all(
    `SELECT * FROM entries ORDER BY datetime(entry_time) DESC LIMIT 500`,
    [],
    (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(rows);
    }
  );
});

// Get entry by id
router.get("/:id", (req, res) => {
  db.get("SELECT * FROM entries WHERE id = ?", [req.params.id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: "Not found" });
    res.json(row);
  });
});

// Mark exit
router.patch("/:id/exit", (req, res) => {
  const exit_time = new Date().toISOString();
  db.run("UPDATE entries SET exit_time = ? WHERE id = ?", [exit_time, req.params.id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ updated: this.changes, exit_time });
  });
});

// Delete entry (also removes images)
router.delete("/:id", (req, res) => {
  db.get("SELECT photo_path, vehicle_photo_path FROM entries WHERE id = ?", [req.params.id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: "Not found" });

    db.run("DELETE FROM entries WHERE id = ?", [req.params.id], function (delErr) {
      if (delErr) return res.status(500).json({ error: delErr.message });

      for (const key of ["photo_path", "vehicle_photo_path"]) {
        const fname = row[key];
        if (fname) {
          const fp = path.join(UPLOAD_DIR, fname);
          fs.promises.unlink(fp).catch(() => {});
        }
      }
      res.json({ deleted: this.changes });
    });
  });
});

export default router;
