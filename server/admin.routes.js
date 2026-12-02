import express from "express";
import bcrypt from "bcryptjs";
import multer from "multer";
import { adminDb } from "./adminDb.js";
import { studentDb } from "./studentsDb.js";

const router = express.Router();
const upload = multer({ dest: "uploads/" });

// ✅ Ensure both DBs are ready


/**
 * POST /api/admin/login
 * Admin login authentication
 */
router.post("/login", async (req, res) => {
  const { username, password } = req.body;
  try {
    const admin = await adminDb.get("SELECT * FROM admins WHERE username = ?", [username]);
    if (!admin) return res.status(401).json({ message: "Invalid username" });

    const match = await bcrypt.compare(password, admin.password);
    if (!match) return res.status(401).json({ message: "Invalid password" });

    res.json({ success: true, message: "Login successful" });
  } catch (err) {
    console.error("Admin login error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/**
 * POST /api/admin/students
 * Add a student record manually
 */
router.post("/students", upload.none(), async (req, res) => {
  try {
    const s = req.body;
    await studentDb.run(
      `INSERT INTO students 
       (name, admission_no, department, degree, specialization, date_of_birth, blood_group, phone_no, email_id, home_address, barcode)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        s.name,
        s.admission_no,
        s.department,
        s.degree,
        s.specialization,
        s.date_of_birth,
        s.blood_group,
        s.phone_no,
        s.email_id,
        s.home_address,
        s.barcode,
      ]
    );
    res.json({ success: true, message: "Student added successfully!" });
  } catch (err) {
    console.error("Failed to add student:", err);
    res.status(500).json({ message: "Error adding student" });
  }
});

export default router;
