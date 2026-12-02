
// server/entries.routes.js

import express from "express";
import multer from "multer";
import fs from "fs";
import path from "path";

import { db } from "./db.js";
import { studentDb } from "./studentsDb.js";

const router = express.Router();

const UPLOAD_DIR =
  process.env.UPLOAD_DIR ||
  path.join(process.cwd(), "server", "uploads");

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),

  filename: (req, file, cb) => {
    const ts = Date.now();
    const ext = path.extname(file.originalname || "").toLowerCase();

    cb(
      null,
      `${ts}-${Math.random().toString(36).slice(2)}${ext}`
    );
  },
});

const upload = multer({ storage });

function parseBoolean(value) {
  return value === true || value === "true" || value === "1" || value === 1;
}

function deleteUploadedFiles(files) {
  for (const file of files || []) {
    if (file) {
      fs.promises
        .unlink(path.join(UPLOAD_DIR, file))
        .catch(() => {});
    }
  }
}

// --------------------------------------------------
// STUDENT BARCODE ATTENDANCE
// POST /api/entries/scan
// --------------------------------------------------

const scansInProgress = new Set();

router.post("/scan", (req, res) => {
  const barcode = String(req.body?.barcode || "").trim();

  if (!barcode) {
    return res.status(400).json({
      error: "Barcode is required.",
    });
  }

  // Prevent simultaneous duplicate requests for the same card.
  if (scansInProgress.has(barcode)) {
    return res.status(409).json({
      error: "This barcode is already being processed.",
    });
  }

  scansInProgress.add(barcode);

  const finish = () => scansInProgress.delete(barcode);

  studentDb.get(
    "SELECT * FROM students WHERE barcode = ?",
    [barcode],
    (studentErr, student) => {
      if (studentErr) {
        finish();
        return res.status(500).json({
          error: studentErr.message,
        });
      }

      if (!student) {
        finish();
        return res.status(404).json({
          error: "Student not found. Check the barcode registration.",
        });
      }

      db.get(
        `SELECT * FROM entries
         WHERE barcode = ?
         AND exit_time IS NULL
         ORDER BY id DESC
         LIMIT 1`,
        [barcode],
        (entryErr, activeEntry) => {
          if (entryErr) {
            finish();
            return res.status(500).json({
              error: entryErr.message,
            });
          }

          const now = new Date().toISOString();

          // Existing active entry means EXIT.
          if (activeEntry) {
            db.run(
              `UPDATE entries
               SET exit_time = ?
               WHERE id = ? AND exit_time IS NULL`,
              [now, activeEntry.id],
              function (updateErr) {
                finish();

                if (updateErr) {
                  return res.status(500).json({
                    error: updateErr.message,
                  });
                }

                if (this.changes === 0) {
                  return res.status(409).json({
                    error: "Attendance record was already updated. Scan again.",
                  });
                }

                return res.json({
                  success: true,
                  action: "EXIT",
                  message: "Student exit recorded successfully.",
                  timestamp: now,
                  student: {
                    id: student.id,
                    name: student.name,
                    admission_no: student.admission_no,
                    department: student.department,
                    degree: student.degree,
                    image_path: student.image_path,
                    barcode: student.barcode,
                  },
                  entry_id: activeEntry.id,
                });
              }
            );

            return;
          }

          // No active entry means ENTRY.
          db.run(
            `INSERT INTO entries (
              type,
              person_category,
              student_id,
              admission_no,
              barcode,
              name,
              department,
              entry_time,
              exit_time
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
            [
              "person",
              "Student",
              student.id,
              student.admission_no,
              barcode,
              student.name,
              student.department || null,
              now,
            ],
            function (insertErr) {
              const entryId = this?.lastID;
              finish();

              if (insertErr) {
                return res.status(500).json({
                  error: insertErr.message,
                });
              }

              return res.status(201).json({
                success: true,
                action: "ENTRY",
                message: "Student entry recorded successfully.",
                timestamp: now,
                student: {
                  id: student.id,
                  name: student.name,
                  admission_no: student.admission_no,
                  department: student.department,
                  degree: student.degree,
                  image_path: student.image_path,
                  barcode: student.barcode,
                },
                entry_id: entryId,
              });
            }
          );
        }
      );
    }
  );
});

// --------------------------------------------------
// MANUAL ENTRY: STAFF AND VISITORS
// POST /api/entries
// --------------------------------------------------

router.post(
  "/",
  upload.fields([
    { name: "photo", maxCount: 1 },
    { name: "vehiclePhoto", maxCount: 1 },
  ]),
  (req, res) => {
    const body = req.body || {};

    const photo_path = req.files?.photo?.[0]?.filename || null;

    const vehicle_photo_path =
      req.files?.vehiclePhoto?.[0]?.filename || null;

    const category = String(body.person_category || body.type || "Visitor")
      .trim();

    const usingVehicle = parseBoolean(
      body.is_existing_vehicle || body.usingVehicle
    );

    const validCategories = ["Staff", "Visitor"];

    if (!validCategories.includes(category)) {
      deleteUploadedFiles([photo_path, vehicle_photo_path]);

      return res.status(400).json({
        error: "Manual entry is only available for Staff and Visitors.",
      });
    }

    if (!body.name?.trim()) {
      deleteUploadedFiles([photo_path, vehicle_photo_path]);

      return res.status(400).json({
        error: "Name is required.",
      });
    }

    if (!photo_path) {
      deleteUploadedFiles([vehicle_photo_path]);

      return res.status(400).json({
        error: "Please capture or upload the person's photograph.",
      });
    }

    if (usingVehicle && !vehicle_photo_path) {
      deleteUploadedFiles([photo_path]);

      return res.status(400).json({
        error: "Please capture or upload the vehicle photograph.",
      });
    }

    const payload = {
      type: "person",
      person_category: category,
      name: body.name.trim(),
      destination: body.destination || null,
      purpose: body.purpose || null,
      gate: body.gate || null,
      host_name: body.host_name || null,
      department: body.department || null,
      is_existing_vehicle: usingVehicle ? 1 : 0,
      vehicle_number: usingVehicle ? body.vehicle_number || body.vehicleNo || null : null,
      vehicle_make: usingVehicle ? body.vehicle_make || null : null,
      vehicle_color: usingVehicle ? body.vehicle_color || null : null,
      vehicle_type: usingVehicle ? body.vehicle_type || body.vehicleType || null : null,
      photo_path,
      vehicle_photo_path: usingVehicle ? vehicle_photo_path : null,
      entry_time: new Date().toISOString(),
      exit_time: null,
      notes: body.notes || null,
    };

    const stmt = `
      INSERT INTO entries (
        type, person_category, name, destination, purpose,
        gate, host_name, department, is_existing_vehicle,
        vehicle_number, vehicle_make, vehicle_color, vehicle_type,
        photo_path, vehicle_photo_path, entry_time, exit_time, notes
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const params = [
      payload.type,
      payload.person_category,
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
      payload.vehicle_type,
      payload.photo_path,
      payload.vehicle_photo_path,
      payload.entry_time,
      payload.exit_time,
      payload.notes,
    ];

    db.run(stmt, params, function (err) {
      if (err) {
        deleteUploadedFiles([photo_path, vehicle_photo_path]);

        return res.status(500).json({
          error: err.message,
        });
      }

      res.status(201).json({
        id: this.lastID,
        ...payload,
      });
    });
  }
);

// --------------------------------------------------
// LIST ENTRIES
// --------------------------------------------------

router.get("/", (req, res) => {
  db.all(
    `SELECT * FROM entries
     ORDER BY datetime(entry_time) DESC
     LIMIT 500`,
    [],
    (err, rows) => {
      if (err) {
        return res.status(500).json({
          error: err.message,
        });
      }

      res.json(rows);
    }
  );
});

// --------------------------------------------------
// GET ENTRY BY ID
// --------------------------------------------------

router.get("/:id", (req, res) => {
  db.get(
    "SELECT * FROM entries WHERE id = ?",
    [req.params.id],
    (err, row) => {
      if (err) {
        return res.status(500).json({
          error: err.message,
        });
      }

      if (!row) {
        return res.status(404).json({
          error: "Entry not found.",
        });
      }

      res.json(row);
    }
  );
});

// --------------------------------------------------
// MARK EXIT
// --------------------------------------------------

router.patch("/:id/exit", (req, res) => {
  const exit_time = new Date().toISOString();

  db.run(
    `UPDATE entries
     SET exit_time = ?
     WHERE id = ? AND exit_time IS NULL`,
    [exit_time, req.params.id],
    function (err) {
      if (err) {
        return res.status(500).json({
          error: err.message,
        });
      }

      if (this.changes === 0) {
        return res.status(404).json({
          error: "Active entry not found.",
        });
      }

      res.json({
        updated: this.changes,
        exit_time,
      });
    }
  );
});

// --------------------------------------------------
// DELETE ENTRY
// --------------------------------------------------

router.delete("/:id", (req, res) => {
  db.get(
    `SELECT photo_path, vehicle_photo_path
     FROM entries WHERE id = ?`,
    [req.params.id],
    (err, row) => {
      if (err) {
        return res.status(500).json({
          error: err.message,
        });
      }

      if (!row) {
        return res.status(404).json({
          error: "Entry not found.",
        });
      }

      db.run(
        "DELETE FROM entries WHERE id = ?",
        [req.params.id],
        function (deleteErr) {
          if (deleteErr) {
            return res.status(500).json({
              error: deleteErr.message,
            });
          }

          deleteUploadedFiles([
            row.photo_path,
            row.vehicle_photo_path,
          ]);

          res.json({
            deleted: this.changes,
          });
        }
      );
    }
  );
});

export default router;
