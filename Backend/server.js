// server.js
import express from "express";
import cors from "cors";
import mysql from "mysql2";

const app = express();
app.use(cors());
app.use(express.json());

const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "12345", // change if needed
  database: "hms",
});

db.connect((err) => {
  if (err) {
    console.error("❌ DB connection failed:", err);
  } else {
    console.log("✅ DB connected");
  }
});

// Helper to run a query as a Promise
const qPromise = (sql, params=[]) => new Promise((res, rej) => {
  db.query(sql, params, (err, result) => err ? rej(err) : res(result));
});

/* -----------------------
   Rooms endpoint (for frontend dropdown)
------------------------*/
app.get("/rooms", async (req, res) => {
  try {
    const rows = await qPromise(`
      SELECT 
        room_id,
        room_number,
        room_type,
        capacity,
        room_status
      FROM room
      ORDER BY room_number ASC
    `);

    res.json(rows);
  } catch (err) {
    console.error("GET /rooms error:", err);
    res.status(500).json({ error: "Failed to fetch rooms" });
  }
});


/* -----------------------
  Students endpoints (singular /student used by frontend)
------------------------*/
// get all students with room info
app.get("/student", async (req, res) => {
  try {
    const rows = await qPromise(`
      SELECT 
        s.*, 
        r.room_number,           -- ADDED
        r.room_type, 
        r.capacity, 
        r.room_status
      FROM student s
      LEFT JOIN room r ON s.room_id = r.room_id
      ORDER BY s.student_id ASC
    `);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch students" });
  }
});

// search
app.get("/student/search", async (req, res) => {
  const { query } = req.query;
  try {
    const rows = await qPromise(
      `SELECT 
         s.*, 
         r.room_number,        -- ADDED
         r.room_type 
       FROM student s 
       LEFT JOIN room r ON s.room_id = r.room_id 
       WHERE s.student_name LIKE ? OR s.roll_no LIKE ?`,
      [`%${query}%`, `%${query}%`]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Search failed" });
  }
});

// add student
app.post("/student", async (req, res) => {
  try {
    const { student_name, contact_no="", email, roll_no, password="", room_id } = req.body;

    if (!student_name || !email || !roll_no) {
      return res.status(400).json({ error: "student_name, email and roll_no are required" });
    }

    if (!room_id) {
      return res.status(400).json({ error: "room_id is required (select a room)" });
    }

    // ensure room exists and has capacity
    const roomRows = await qPromise(
      `SELECT capacity, (SELECT COUNT(*) FROM student WHERE room_id = ?) AS occupied FROM room WHERE room_id = ?`,
      [room_id, room_id]
    );

    if (roomRows.length === 0) return res.status(404).json({ error: "Selected room does not exist" });

    const { capacity, occupied } = roomRows[0];
    if (occupied >= capacity) return res.status(400).json({ error: "Selected room is full" });

    // insert student
    await qPromise(
      `INSERT INTO student (room_id, student_name, contact_no, email, roll_no, password) VALUES (?, ?, ?, ?, ?, ?)`,
      [room_id, student_name, contact_no, email, roll_no, password]
    );

    // update room status (occupied / available)
    await qPromise(
      `UPDATE room SET room_status = IF((SELECT COUNT(*) FROM student WHERE room_id = ?) >= capacity, 'occupied', 'available') WHERE room_id = ?`,
      [room_id, room_id]
    );

    res.json({ message: "Student added" });
  } catch (err) {
    console.error("POST /student error:", err);
    // handle duplicate key for email or roll_no
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ error: "Email or roll_no already exists" });
    }
    res.status(500).json({ error: "Failed to add student" });
  }
});

// update student
app.put("/student/:id", async (req, res) => {
  const { id } = req.params;
  const { student_name, contact_no="", email, roll_no, password="", room_id } = req.body;

  try {
    // ensure student exists
    const stu = await qPromise("SELECT * FROM student WHERE student_id = ?", [id]);
    if (stu.length === 0) return res.status(404).json({ error: "Student not found" });

    // if room_id provided, ensure room exists
    if (room_id) {
      const roomRows = await qPromise("SELECT capacity FROM room WHERE room_id = ?", [room_id]);
      if (roomRows.length === 0) return res.status(404).json({ error: "Selected room does not exist" });
    }

    await qPromise(
      `UPDATE student SET student_name=?, contact_no=?, email=?, roll_no=?, password=?, room_id=? WHERE student_id=?`,
      [student_name, contact_no, email, roll_no, password, room_id || null, id]
    );

    // refresh all room statuses (safe)
    await qPromise(
      `UPDATE room SET room_status = IF((SELECT COUNT(*) FROM student WHERE room_id = room.room_id) >= capacity, 'occupied', 'available')`
    );

    res.json({ message: "Student updated" });
  } catch (err) {
    console.error("PUT /student/:id error:", err);
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ error: "Email or roll_no already exists" });
    }
    res.status(500).json({ error: "Failed to update student" });
  }
});

// delete student
app.delete("/student/:id", async (req, res) => {
  const { id } = req.params;
  try {
    const rows = await qPromise("SELECT room_id FROM student WHERE student_id = ?", [id]);
    if (rows.length === 0) return res.status(404).json({ error: "Student not found" });
    const room_id = rows[0].room_id;

    await qPromise("DELETE FROM student WHERE student_id = ?", [id]);

    if (room_id) {
      await qPromise(
        `UPDATE room SET room_status = IF((SELECT COUNT(*) FROM student WHERE room_id = ?) >= capacity, 'occupied', 'available') WHERE room_id = ?`,
        [room_id, room_id]
      );
    }

    res.json({ message: "Student deleted" });
  } catch (err) {
    console.error("DELETE /student/:id error:", err);
    res.status(500).json({ error: "Failed to delete student" });
  }
});

// student logs
app.get("/student/:id/logs", async (req, res) => {
  const { id } = req.params;
  try {
    const logs = await qPromise("SELECT * FROM studentlog WHERE student_id = ? ORDER BY log_time DESC", [id]);
    res.json(logs);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch logs" });
  }
});

app.listen(5000, () => console.log("🚀 Server running on port 5000"));
/* ------------------------------------------------------
   ROOM ENDPOINTS (Full CRUD + Search + Occupants)
-------------------------------------------------------*/

const ROOM_TYPE_CAPACITY = {
  "double": 2,
  "triple": 3,
  "double bathroom": 2,
  "triple bathroom": 3,
  "double ac": 2,
  "triple ac": 3,
  "double cooler": 2,
  "triple cooler": 3,
};

const normalizeType = (t) => t?.toString().trim().toLowerCase() || "";

/* ---------------------------
    GET all rooms + occupants
---------------------------- */
app.get("/room", async (req, res) => {
  try {
    const rooms = await qPromise(`
      SELECT 
        r.room_id,
        r.room_number,
        r.hostel_id,
        r.room_type,
        r.capacity,
        (SELECT COUNT(*) FROM student s WHERE s.room_id = r.room_id) AS occupied,
        CASE
          WHEN (SELECT COUNT(*) FROM student s WHERE s.room_id = r.room_id) = 0 THEN 'vacant'
          WHEN (SELECT COUNT(*) FROM student s WHERE s.room_id = r.room_id) < r.capacity THEN 'partial'
          ELSE 'occupied'
        END AS room_status
      FROM room r
      ORDER BY r.room_number ASC
    `);

    for (const r of rooms) {
      const studs = await qPromise(
        `SELECT student_id, student_name, roll_no FROM student WHERE room_id = ? ORDER BY student_name`,
        [r.room_id]
      );
      r.students = studs;
    }

    res.json(rooms);
  } catch (err) {
    console.error("GET /room error:", err);
    res.status(500).json({ error: "Failed to fetch rooms" });
  }
});

/* ---------------------------
              SEARCH
---------------------------- */
app.get("/room/search", async (req, res) => {
  const { query } = req.query;
  try {
    const rooms = await qPromise(
      `SELECT room_id, room_number, room_type, capacity, room_status 
       FROM room 
       WHERE room_number LIKE ? OR room_type LIKE ?
       ORDER BY room_number ASC`,
      [`%${query}%`, `%${query}%`]
    );
    res.json(rooms);
  } catch (err) {
    console.error("GET /room/search error:", err);
    res.status(500).json({ error: "Search failed" });
  }
});

/* ---------------------------
          ADD ROOM
---------------------------- */
app.post("/room", async (req, res) => {
  try {
    let { room_number, room_type, hostel_id = null } = req.body;

    if (!room_number || !room_type)
      return res.status(400).json({ error: "room_number and room_type are required" });

    room_number = room_number.toString().trim();
    room_type = normalizeType(room_type);

    const capacity = ROOM_TYPE_CAPACITY[room_type];
    if (!capacity) return res.status(400).json({ error: "Invalid room_type" });

    const dup = await qPromise(
      `SELECT room_id FROM room WHERE room_number = ?`,
      [room_number]
    );
    if (dup.length) return res.status(409).json({ error: "Room number already exists" });

    await qPromise(
      `INSERT INTO room (room_number, hostel_id, room_type, capacity, room_status)
       VALUES (?, ?, ?, ?, 'vacant')`,
      [room_number, hostel_id, room_type, capacity]
    );

    res.json({ message: "Room added successfully" });
  } catch (err) {
    console.error("POST /room error:", err);
    res.status(500).json({ error: "Failed to add room" });
  }
});

/* ---------------------------
          UPDATE ROOM
---------------------------- */
app.put("/room/:id", async (req, res) => {
  try {
    const { id } = req.params;
    let { room_number, room_type } = req.body;

    const room = await qPromise(`SELECT * FROM room WHERE room_id = ?`, [id]);
    if (!room.length) return res.status(404).json({ error: "Room not found" });

    const updates = [];
    const params = [];

    if (room_number) {
      updates.push("room_number = ?");
      params.push(room_number.trim());
    }

    if (room_type) {
      const nt = normalizeType(room_type);
      const cap = ROOM_TYPE_CAPACITY[nt];
      if (!cap) return res.status(400).json({ error: "Invalid room_type" });

      updates.push("room_type = ?", "capacity = ?");
      params.push(nt, cap);
    }

    params.push(id);

    await qPromise(`UPDATE room SET ${updates.join(", ")} WHERE room_id = ?`, params);

    res.json({ message: "Room updated successfully" });
  } catch (err) {
    console.error("PUT /room/:id error:", err);
    res.status(500).json({ error: "Failed to update room" });
  }
});

/* ---------------------------
         DELETE ROOM
---------------------------- */
app.delete("/room/:id", async (req, res) => {
  const { id } = req.params;
  const force = String(req.query.force || "").toLowerCase() === "true";

  try {
    const [occ] = await qPromise(
      `SELECT COUNT(*) AS total FROM student WHERE room_id = ?`,
      [id]
    );
    const count = Number(occ?.total || 0);

    if (count > 0 && !force) {
      const blockers = await qPromise(
        `SELECT student_id, student_name, roll_no FROM student WHERE room_id = ?`,
        [id]
      );
      return res.status(400).json({
        error: "Room has students assigned",
        occupied: count,
        students: blockers,
      });
    }

    if (force && count > 0) {
      await qPromise(`UPDATE student SET room_id = NULL WHERE room_id = ?`, [id]);
    }

    const result = await qPromise(`DELETE FROM room WHERE room_id = ?`, [id]);

    if (result.affectedRows === 0)
      return res.status(404).json({ error: "Room not found" });

    res.json({
      message:
        force && count > 0
          ? "Room force-deleted (students unassigned)."
          : "Room deleted.",
    });
  } catch (err) {
    console.error("DELETE /room/:id error:", err);
    res.status(500).json({ error: "Failed to delete room" });
  }
});

/* ------------------------------------------------------
   STAFF MANAGEMENT  (CRUD)
-------------------------------------------------------*/

// Get all staff
app.get("/staff", async (req, res) => {
  try {
    const rows = await qPromise(`
      SELECT staff_id, hostel_id, staff_name, role, password
      FROM staff
      ORDER BY staff_id ASC
    `);
    res.json(rows);
  } catch (err) {
    console.error("GET /staff error:", err);
    res.status(500).json({ error: "Failed to fetch staff" });
  }
});

// Add staff
app.post("/staff", async (req, res) => {
  try {
    const { staff_name, role, password, hostel_id = null } = req.body;
    if (!staff_name || !role || !password) {
      return res.status(400).json({ error: "staff_name, role and password are required" });
    }

    await qPromise(
      `INSERT INTO staff (staff_name, role, password, hostel_id) VALUES (?, ?, ?, ?)`,
      [staff_name, role, password, hostel_id]
    );
    res.json({ message: "Staff added successfully" });
  } catch (err) {
    console.error("POST /staff error:", err);
    res.status(500).json({ error: "Failed to add staff" });
  }
});

// Update staff
app.put("/staff/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { staff_name, role, password, hostel_id = null } = req.body;

    const exists = await qPromise(`SELECT staff_id FROM staff WHERE staff_id = ?`, [id]);
    if (!exists.length) return res.status(404).json({ error: "Staff not found" });

    await qPromise(
      `UPDATE staff SET staff_name=?, role=?, password=?, hostel_id=? WHERE staff_id=?`,
      [staff_name, role, password, hostel_id, id]
    );
    res.json({ message: "Staff updated successfully" });
  } catch (err) {
    console.error("PUT /staff/:id error:", err);
    res.status(500).json({ error: "Failed to update staff" });
  }
});

// Delete staff
app.delete("/staff/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const result = await qPromise(`DELETE FROM staff WHERE staff_id = ?`, [id]);
    if (result.affectedRows === 0) return res.status(404).json({ error: "Staff not found" });
    res.json({ message: "Staff deleted successfully" });
  } catch (err) {
    console.error("DELETE /staff/:id error:", err);
    res.status(500).json({ error: "Failed to delete staff" });
  }
});


/* ------------------------------------------------------
   STAFF ATTENDANCE (Option A: date-based, CSV report)
-------------------------------------------------------*/

// Get attendance for a given date (used to pre-fill radio buttons)
app.get("/staff/attendance", async (req, res) => {
  try {
    const { date } = req.query;
    if (!date) return res.status(400).json({ error: "date (YYYY-MM-DD) is required" });

    const rows = await qPromise(
      `SELECT staff_id, status 
       FROM staff_attendance
       WHERE attendance_date = ?`,
      [date]
    );

    // Return as a map-like array [{staff_id, status}, ...]
    res.json(rows);
  } catch (err) {
    console.error("GET /staff/attendance error:", err);
    res.status(500).json({ error: "Failed to fetch attendance" });
  }
});

// Bulk upsert attendance for a given date
app.post("/staff/attendance/bulk", async (req, res) => {
  try {
    const { date, records } = req.body;
    // records: [{staff_id, status}, ...]

    if (!date || !Array.isArray(records)) {
      return res.status(400).json({ error: "date and records[] are required" });
    }

    // Validate statuses
    const valid = new Set(["present", "half-day", "absent"]);
    for (const r of records) {
      if (!r.staff_id || !valid.has(r.status)) {
        return res.status(400).json({ error: "Invalid record(s) in attendance payload" });
      }
    }

    // Upsert each record based on UNIQUE(staff_id, attendance_date)
    for (const r of records) {
      await qPromise(
        `INSERT INTO staff_attendance (staff_id, attendance_date, status)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE status = VALUES(status)`,
        [r.staff_id, date, r.status]
      );
    }

    res.json({ message: "Attendance saved" });
  } catch (err) {
    console.error("POST /staff/attendance/bulk error:", err);
    res.status(500).json({ error: "Failed to save attendance" });
  }
});

// CSV report for a given date (present + half-day)
app.get("/staff/attendance/report.csv", async (req, res) => {
  try {
    const { date } = req.query;
    if (!date) return res.status(400).json({ error: "date (YYYY-MM-DD) is required" });

    const rows = await qPromise(
      `SELECT s.staff_name, s.role, a.status
       FROM staff_attendance a
       JOIN staff s ON s.staff_id = a.staff_id
       WHERE a.attendance_date = ?
       ORDER BY s.staff_name ASC`,
      [date]
    );

    // Build CSV
    let csv = "Staff Name,Role,Status,Date\n";
    for (const r of rows) {
      // Wrap in quotes to handle commas safely
      csv += `"${r.staff_name}","${r.role}","${r.status}","${date}"\n`;
    }

    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", `attachment; filename=attendance_${date}.csv`);
    res.send(csv);
  } catch (err) {
    console.error("GET /staff/attendance/report.csv error:", err);
    res.status(500).json({ error: "Failed to generate CSV" });
  }
});

/* ------------------------------------------------------
   FEE ENDPOINTS (CRUD + SEARCH)
-------------------------------------------------------*/

// GET all fees with student info
app.get("/fee", async (req, res) => {
  try {
    const rows = await qPromise(`
      SELECT f.*, s.student_name, s.roll_no
      FROM fee f
      LEFT JOIN student s ON f.student_id = s.student_id
      ORDER BY f.fee_id DESC
    `);
    res.json(rows);
  } catch (err) {
    console.error("GET /fee error:", err);
    res.status(500).json({ error: "Failed to fetch fees" });
  }
});

// SEARCH by roll no or fee_id
app.get("/fee/search", async (req, res) => {
  const { query } = req.query;
  try {
    const rows = await qPromise(`
      SELECT f.*, s.student_name, s.roll_no
      FROM fee f
      LEFT JOIN student s ON f.student_id = s.student_id
      WHERE s.roll_no LIKE ? OR f.fee_id LIKE ?
      ORDER BY f.fee_id DESC
    `, [`%${query}%`, `%${query}%`]);

    res.json(rows);
  } catch (err) {
    console.error("GET /fee/search error:", err);
    res.status(500).json({ error: "Search failed" });
  }
});

// ADD fee
app.post("/fee", async (req, res) => {
  try {
    let { student_id, amount, pay_date, status } = req.body;

    if (!student_id || !amount) {
      return res.status(400).json({ error: "Student and amount are required" });
    }

    // ensure student_id is integer
    student_id = Number(student_id);

    // normalize status
    status = (status || "").toLowerCase();
    if (!["paid", "pending"].includes(status)) {
      return res.status(400).json({ error: "Invalid fee status" });
    }

    // handle empty date
    if (!pay_date || pay_date.trim() === "") pay_date = null;

    await qPromise(
      `INSERT INTO fee (student_id, amount, pay_date, status)
       VALUES (?, ?, ?, ?)`,
      [student_id, amount, pay_date, status]
    );

    res.json({ message: "Fee added successfully" });
  } catch (err) {
    console.error("POST /fee error:", err);
    res.status(500).json({ error: "Failed to add fee" });
  }
});

// UPDATE fee
app.put("/fee/:id", async (req, res) => {
  try {
    const { id } = req.params;
    let { student_id, amount, pay_date, status } = req.body;

    if (!amount) return res.status(400).json({ error: "Amount required" });

    // handle null date
    if (!pay_date || pay_date.trim() === "") pay_date = null;

    status = (status || "").toLowerCase();

    await qPromise(
      `UPDATE fee SET student_id=?, amount=?, pay_date=?, status=? WHERE fee_id=?`,
      [student_id, amount, pay_date, status, id]
    );

    res.json({ message: "Fee updated" });
  } catch (err) {
    console.error("PUT /fee/:id error:", err);
    res.status(500).json({ error: "Failed to update fee" });
  }
});

// DELETE fee
app.delete("/fee/:id", async (req, res) => {
  try {
    const { id } = req.params;

    await qPromise(`DELETE FROM fee WHERE fee_id=?`, [id]);

    res.json({ message: "Fee deleted" });
  } catch (err) {
    console.error("DELETE /fee/:id error:", err);
    res.status(500).json({ error: "Failed to delete fee" });
  }
});


/* ------------------------------------------------------
   COMPLAINT ENDPOINTS (CRUD + SEARCH)
   Table: complaint(complaint_id PK, student_id FK, staff_id FK null,
                    description TEXT NOT NULL,
                    status ENUM('open','in_progress','resolved') NOT NULL,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP)
-------------------------------------------------------*/

// small helper – normalize allowed status values
const normalizeComplaintStatus = (s) => {
  const v = (s || "").toString().trim().toLowerCase();
  if (["open", "in_progress", "resolved"].includes(v)) return v;
  return null;
};

// GET all complaints with student + staff info
app.get("/complaint", async (req, res) => {
  try {
    const rows = await qPromise(
      `
      SELECT 
        c.complaint_id,
        c.student_id,
        s.student_name,
        s.roll_no,
        c.staff_id,
        st.staff_name,
        st.role AS staff_role,
        c.description,
        c.status,
        c.created_at
      FROM complaint c
      LEFT JOIN student s ON c.student_id = s.student_id
      LEFT JOIN staff   st ON c.staff_id   = st.staff_id
      ORDER BY c.created_at DESC, c.complaint_id DESC
      `
    );
    res.json(rows);
  } catch (err) {
    console.error("GET /complaint error:", err);
    res.status(500).json({ error: "Failed to fetch complaints" });
  }
});

// OPTIONAL: search by description, status, student name/roll, staff name
app.get("/complaint/search", async (req, res) => {
  const q = `%${(req.query.query || "").toString().trim()}%`;
  try {
    const rows = await qPromise(
      `
      SELECT 
        c.complaint_id,
        c.student_id,
        s.student_name,
        s.roll_no,
        c.staff_id,
        st.staff_name,
        st.role AS staff_role,
        c.description,
        c.status,
        c.created_at
      FROM complaint c
      LEFT JOIN student s ON c.student_id = s.student_id
      LEFT JOIN staff   st ON c.staff_id   = st.staff_id
      WHERE c.description LIKE ?
         OR c.status      LIKE ?
         OR s.student_name LIKE ?
         OR s.roll_no      LIKE ?
         OR st.staff_name  LIKE ?
      ORDER BY c.created_at DESC, c.complaint_id DESC
      `,
      [q, q, q, q, q]
    );
    res.json(rows);
  } catch (err) {
    console.error("GET /complaint/search error:", err);
    res.status(500).json({ error: "Search failed" });
  }
});

// CREATE complaint
app.post("/complaint", async (req, res) => {
  try {
    let { student_id, staff_id, description, status } = req.body;

    // required
    if (!student_id || !description) {
      return res
        .status(400)
        .json({ error: "student_id and description are required" });
    }

    // default status = open if missing
    const normalized = normalizeComplaintStatus(status) || "open";

    // allow null staff_id
    if (staff_id === "" || staff_id === undefined) staff_id = null;

    // validate student exists
    const s = await qPromise(`SELECT student_id FROM student WHERE student_id = ?`, [student_id]);
    if (s.length === 0) {
      return res.status(404).json({ error: "Student not found" });
    }

    // if staff provided, validate staff exists
    if (staff_id !== null) {
      const st = await qPromise(`SELECT staff_id FROM staff WHERE staff_id = ?`, [staff_id]);
      if (st.length === 0) {
        return res.status(404).json({ error: "Staff not found" });
      }
    }

    await qPromise(
      `
      INSERT INTO complaint (student_id, staff_id, description, status)
      VALUES (?, ?, ?, ?)
      `,
      [student_id, staff_id, description.trim(), normalized]
    );

    res.json({ message: "Complaint created" });
  } catch (err) {
    console.error("POST /complaint error:", err);
    res.status(500).json({ error: "Failed to create complaint" });
  }
});

// UPDATE complaint (status and/or staff)
app.put("/complaint/:id", async (req, res) => {
  try {
    const { id } = req.params;
    let { status, staff_id } = req.body;

    // ensure complaint exists
    const c = await qPromise(`SELECT * FROM complaint WHERE complaint_id = ?`, [id]);
    if (c.length === 0) return res.status(404).json({ error: "Complaint not found" });

    // build dynamic update
    const updates = [];
    const params = [];

    if (status !== undefined) {
      const normalized = normalizeComplaintStatus(status);
      if (!normalized) {
        return res.status(400).json({ error: "Invalid status" });
      }
      updates.push("status = ?");
      params.push(normalized);
    }

    if (staff_id !== undefined) {
      // allow null to unassign
      if (staff_id === "" || staff_id === null) {
        updates.push("staff_id = NULL");
      } else {
        // verify staff exists
        const st = await qPromise(`SELECT staff_id FROM staff WHERE staff_id = ?`, [staff_id]);
        if (st.length === 0) {
          return res.status(404).json({ error: "Staff not found" });
        }
        updates.push("staff_id = ?");
        params.push(staff_id);
      }
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: "No fields to update" });
    }

    params.push(id);
    await qPromise(`UPDATE complaint SET ${updates.join(", ")} WHERE complaint_id = ?`, params);

    res.json({ message: "Complaint updated" });
  } catch (err) {
    console.error("PUT /complaint/:id error:", err);
    res.status(500).json({ error: "Failed to update complaint" });
  }
});

// DELETE complaint
app.delete("/complaint/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const result = await qPromise(`DELETE FROM complaint WHERE complaint_id = ?`, [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Complaint not found" });
    }

    res.json({ message: "Complaint deleted" });
  } catch (err) {
    console.error("DELETE /complaint/:id error:", err);
    res.status(500).json({ error: "Failed to delete complaint" });
  }
});

/* ------------------------------------------------------
   DASHBOARD STATISTICS ENDPOINT
-------------------------------------------------------*/

app.get("/dashboard-stats", async (req, res) => {
  try {
    // Fetch everything in parallel (faster)
    const [students, rooms, staff, complaints] = await Promise.all([
      qPromise("SELECT student_id FROM student"),
      qPromise("SELECT room_status FROM room"),
      qPromise("SELECT staff_id FROM staff"),
      qPromise("SELECT status FROM complaint"),
    ]);

    const occupiedRooms = rooms.filter(r => r.room_status === "occupied").length;
    const vacantRooms = rooms.filter(r => r.room_status === "vacant").length;

    const openComplaints = complaints.filter(c => c.status === "open").length;
    const resolvedComplaints = complaints.filter(c => c.status === "resolved").length;

    res.json({
      totalStudents: students.length,
      totalStaff: staff.length,
      totalRooms: rooms.length,
      occupiedRooms,
      vacantRooms,
      totalComplaints: complaints.length,
      openComplaints,
      resolvedComplaints,
    });

  } catch (err) {
    console.error("GET /dashboard-stats error:", err);
    res.status(500).json({ error: "Failed to load dashboard stats" });
  }
});


/* ------------------------------------------------------
   VISITOR ENDPOINTS (Add, List, Checkout, Delete)
-------------------------------------------------------*/

// GET all visitors with student info
app.get("/visitor", async (req, res) => {
  try {
    const rows = await qPromise(`
      SELECT 
        v.visitor_id,
        v.student_id,
        v.visitor_name,
        v.checkin_time,
        v.checkout_time,
        s.student_name,
        s.roll_no
      FROM visitor v
      LEFT JOIN student s ON v.student_id = s.student_id
      ORDER BY v.visitor_id DESC
    `);

    res.json(rows);
  } catch (err) {
    console.error("GET /visitor error:", err);
    res.status(500).json({ error: "Failed to fetch visitors" });
  }
});

// ADD visitor
app.post("/visitor", async (req, res) => {
  try {
    const { student_id, visitor_name, checkin_time } = req.body;

    if (!student_id || !visitor_name || !checkin_time) {
      return res.status(400).json({ error: "Required fields are missing" });
    }

    await qPromise(
      `INSERT INTO visitor (student_id, visitor_name, checkin_time)
       VALUES (?, ?, ?)`,
      [student_id, visitor_name, checkin_time]
    );

    res.json({ message: "Visitor added successfully" });
  } catch (err) {
    console.error("POST /visitor error:", err);
    res.status(500).json({ error: "Failed to add visitor" });
  }
});

// MARK CHECKOUT
app.put("/visitor/:id/checkout", async (req, res) => {
  const { id } = req.params;

  try {
    await qPromise(
      `UPDATE visitor 
       SET checkout_time = NOW()
       WHERE visitor_id = ?`,
      [id]
    );

    res.json({ message: "Checkout updated" });
  } catch (err) {
    console.error("PUT /visitor/:id/checkout error:", err);
    res.status(500).json({ error: "Failed to update checkout" });
  }
});

// DELETE visitor
app.delete("/visitor/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const result = await qPromise(
      `DELETE FROM visitor WHERE visitor_id = ?`,
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Visitor not found" });
    }

    res.json({ message: "Visitor deleted" });
  } catch (err) {
    console.error("DELETE /visitor/:id error:", err);
    res.status(500).json({ error: "Failed to delete visitor" });
  }
});

/* ------------------------------------------------------
   STUDENT LOG ENDPOINTS
-------------------------------------------------------*/

/*
Table:
studentlog(
  log_id INT PK AI,
  student_id INT FK,
  status ENUM('checkin','checkout'),
  log_time DATETIME DEFAULT CURRENT_TIMESTAMP
)
*/

/* ------------------------------------------------------
   GET ALL LOGS (with student name + roll)
-------------------------------------------------------*/
app.get("/studentlog", async (req, res) => {
  try {
    const rows = await qPromise(`
      SELECT 
        sl.log_id,
        sl.student_id,
        sl.status,
        sl.log_time,
        s.student_name,
        s.roll_no
      FROM studentlog sl
      LEFT JOIN student s ON s.student_id = sl.student_id
      ORDER BY sl.log_time DESC
    `);

    res.json(rows);
  } catch (err) {
    console.error("GET /studentlog error:", err);
    res.status(500).json({ error: "Failed to fetch student logs" });
  }
});


/* ------------------------------------------------------
   GET LOGS OF A SPECIFIC STUDENT
-------------------------------------------------------*/
app.get("/student/:id/logs", async (req, res) => {
  const { id } = req.params;

  try {
    const logs = await qPromise(
      `
      SELECT 
        log_id, student_id, status, log_time
      FROM studentlog
      WHERE student_id = ?
      ORDER BY log_time DESC
      `,
      [id]
    );

    res.json(logs);
  } catch (err) {
    console.error("GET /student/:id/logs error:", err);
    res.status(500).json({ error: "Failed to fetch logs" });
  }
});


/* ------------------------------------------------------
   ADD NEW LOG ENTRY
-------------------------------------------------------*/
app.post("/studentlog", async (req, res) => {
  const { student_id, status } = req.body;

  if (!student_id || !status) {
    return res.status(400).json({ error: "student_id and status are required" });
  }

  if (!["checkin", "checkout"].includes(status)) {
    return res.status(400).json({ error: "Invalid status value" });
  }

  try {
    // Ensure student exists
    const stu = await qPromise(
      `SELECT student_id FROM student WHERE student_id = ?`,
      [student_id]
    );
    if (stu.length === 0) {
      return res.status(404).json({ error: "Student not found" });
    }

    // Insert new log
    await qPromise(
      `
      INSERT INTO studentlog (student_id, status)
      VALUES (?, ?)
      `,
      [student_id, status]
    );

    res.json({ message: "Log added successfully" });
  } catch (err) {
    console.error("POST /studentlog error:", err);
    res.status(500).json({ error: "Failed to add log" });
  }
});


/* ------------------------------------------------------
   DELETE LOG ENTRY
-------------------------------------------------------*/
app.delete("/studentlog/:log_id", async (req, res) => {
  const { log_id } = req.params;

  try {
    const result = await qPromise(
      `DELETE FROM studentlog WHERE log_id = ?`,
      [log_id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Log entry not found" });
    }

    res.json({ message: "Log deleted successfully" });
  } catch (err) {
    console.error("DELETE /studentlog/:log_id error:", err);
    res.status(500).json({ error: "Failed to delete log" });
  }
});
