// students.routes.js
import express from "express";
import multer from "multer";
import fs from "fs";
import path from "path";
import { studentDb } from "./studentsDb.js";

const router = express.Router();

// Directory for student images
const UPLOAD_DIR = path.join(process.cwd(), "uploads", "students");
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// Multer config
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ts = Date.now();
    const ext = path.extname(file.originalname || "");
    cb(null, `${ts}-${Math.random().toString(36).slice(2)}${ext}`);
  },
});
const upload = multer({ storage });

// Add new student
router.post("/", upload.single("image"), (req, res) => {
  const body = req.body || {};
  const image_path = req.file ? req.file.filename : null;

  if (!body.name || !body.admission_no) {
    return res.status(400).json({ error: "Name and Admission number required." });
  }

  const stmt = `
    INSERT INTO students 
    (name, admission_no, department, degree, specialization, date_of_birth,
     blood_group, phone_no, email_id, home_address, barcode, image_path)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
  `;

  const params = [
    body.name,
    body.admission_no,
    body.department,
    body.degree,
    body.specialization,
    body.date_of_birth,
    body.blood_group,
    body.phone_no,
    body.email_id,
    body.home_address,
    body.barcode,
    image_path,
  ];

  studentDb.run(stmt, params, function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.status(201).json({ id: this.lastID, ...body, image_path });
  });
});

// Fetch student by barcode
router.get("/barcode/:code", (req, res) => {
  const code = req.params.code;
  studentDb.get(`SELECT * FROM students WHERE barcode = ?`, [code], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: "Student not found" });
    res.json(row);
  });
});

export default router;
