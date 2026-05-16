// src/Pages/Staff.jsx
import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";

function Staff() {
  const [staff, setStaff] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Add staff modal
  const [showAdd, setShowAdd] = useState(false);
  const [newStaff, setNewStaff] = useState({
    staff_name: "",
    role: "",
    password: "",
    hostel_id: ""
  });

  // Edit staff modal
  const [showEdit, setShowEdit] = useState(false);
  const [editData, setEditData] = useState(null);

  // Attendance modal
  const [showAttendance, setShowAttendance] = useState(false);
  const [attendanceDate, setAttendanceDate] = useState("");
  const [attendanceMap, setAttendanceMap] = useState({}); // { [staff_id]: 'present'|'half-day'|'absent' }

  const fetchStaff = async () => {
    try {
      setLoading(true);
      const res = await axios.get("http://localhost:5000/staff");
      setStaff(res.data || []);
    } catch (err) {
      console.error(err);
      setError("Failed to load staff");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStaff();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return staff;
    return staff.filter(
      (s) =>
        s.staff_name.toLowerCase().includes(q) ||
        s.role.toLowerCase().includes(q)
    );
  }, [search, staff]);

  /* ---------- Add ---------- */
  const handleAddSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post("http://localhost:5000/staff", {
        ...newStaff,
        hostel_id: newStaff.hostel_id ? Number(newStaff.hostel_id) : null
      });
      setShowAdd(false);
      setNewStaff({ staff_name: "", role: "", password: "", hostel_id: "" });
      fetchStaff();
    } catch (err) {
      console.error(err);
      alert("Failed to add staff");
    }
  };

  /* ---------- Edit ---------- */
  const openEdit = (row) => {
    setEditData({ ...row });
    setShowEdit(true);
  };

  const handleEditSave = async () => {
    try {
      await axios.put(
        `http://localhost:5000/staff/${editData.staff_id}`,
        {
          staff_name: editData.staff_name,
          role: editData.role,
          password: editData.password,
          hostel_id: editData.hostel_id ? Number(editData.hostel_id) : null
        }
      );
      setShowEdit(false);
      setEditData(null);
      fetchStaff();
    } catch (err) {
      console.error(err);
      alert("Failed to update staff");
    }
  };

  /* ---------- Delete ---------- */
  const handleDelete = async (id) => {
    if (!window.confirm("Delete this staff member?")) return;
    try {
      await axios.delete(`http://localhost:5000/staff/${id}`);
      fetchStaff();
    } catch (err) {
      console.error(err);
      alert("Failed to delete staff");
    }
  };

  /* ---------- Attendance ---------- */
  const openAttendance = async () => {
    setAttendanceMap({});
    setAttendanceDate("");
    setShowAttendance(true);
  };

  // When user picks date, preload existing records to pre-check radios
  const loadAttendanceForDate = async (date) => {
    if (!date) return;
    try {
      const res = await axios.get("http://localhost:5000/staff/attendance", {
        params: { date }
      });
      const map = {};
      for (const r of res.data || []) {
        map[r.staff_id] = r.status; // 'present'|'half-day'|'absent'
      }
      setAttendanceMap(map);
    } catch (err) {
      console.error(err);
      alert("Failed to load attendance for selected date");
    }
  };

  const onChangeDate = async (e) => {
    const d = e.target.value;
    setAttendanceDate(d);
    await loadAttendanceForDate(d);
  };

  const setStatus = (staff_id, status) => {
    setAttendanceMap((prev) => ({ ...prev, [staff_id]: status }));
  };

  const handleAttendanceSave = async () => {
    if (!attendanceDate) {
      alert("Please select a date");
      return;
    }
    // Build records array for all staff (only those selected will be sent)
    const records = Object.entries(attendanceMap).map(([staff_id, status]) => ({
      staff_id: Number(staff_id),
      status
    }));

    try {
      await axios.post("http://localhost:5000/staff/attendance/bulk", {
        date: attendanceDate,
        records
      });
      alert("Attendance saved");
      setShowAttendance(false);
    } catch (err) {
      console.error(err);
      alert("Failed to save attendance");
    }
  };

  const handleDownloadCSV = () => {
    if (!attendanceDate) {
      alert("Please select a date");
      return;
    }
    const url = `http://localhost:5000/staff/attendance/report.csv?date=${encodeURIComponent(
      attendanceDate
    )}`;
    window.open(url, "_blank");
  };

  return (
    <div className="container py-4">
      <div className="d-flex justify-content-between align-items-start mb-3">
        <div>
          <h2 className="fw-bold">Staff Management</h2>
          <p className="text-muted">View, manage, and mark attendance</p>
        </div>
        <div className="d-flex gap-2">
          <button className="btn btn-outline-secondary" onClick={openAttendance}>
            Mark Attendance
          </button>
          <button className="btn btn-primary" onClick={() => setShowAdd(true)}>
            + Add Staff
          </button>
        </div>
      </div>

      <input
        className="form-control mb-3"
        placeholder="Search by name or role..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {error && <div className="alert alert-danger py-2">{error}</div>}

      <div className="card shadow-sm">
        <div className="table-responsive">
          <table className="table table-hover mb-0">
            <thead className="table-light">
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Role</th>
                <th>Hostel ID</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="5" className="text-center py-4">Loading...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan="5" className="text-center py-4">No staff found</td></tr>
              ) : (
                filtered.map((s) => (
                  <tr key={s.staff_id}>
                    <td>{s.staff_id}</td>
                    <td>{s.staff_name}</td>
                    <td>{s.role}</td>
                    <td>{s.hostel_id || "-"}</td>
                    <td>
                      <button
                        className="btn btn-sm btn-outline-primary me-2"
                        onClick={() => openEdit(s)}
                      >
                        Edit
                      </button>
                      <button
                        className="btn btn-sm btn-outline-danger"
                        onClick={() => handleDelete(s.staff_id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ADD MODAL */}
      {showAdd && (
        <div className="modal show d-block" style={{ background: "#0005" }}>
          <div className="modal-dialog modal-dialog-centered">
            <form className="modal-content" onSubmit={handleAddSubmit}>
              <div className="modal-header">
                <h5 className="modal-title">Add Staff</h5>
                <button className="btn-close" type="button" onClick={() => setShowAdd(false)} />
              </div>
              <div className="modal-body">
                <input
                  className="form-control mb-2"
                  placeholder="Name"
                  value={newStaff.staff_name}
                  onChange={(e) => setNewStaff({ ...newStaff, staff_name: e.target.value })}
                  required
                />
                <input
                  className="form-control mb-2"
                  placeholder="Role"
                  value={newStaff.role}
                  onChange={(e) => setNewStaff({ ...newStaff, role: e.target.value })}
                  required
                />
                <input
                  className="form-control mb-2"
                  placeholder="Hostel ID (optional)"
                  value={newStaff.hostel_id}
                  onChange={(e) => setNewStaff({ ...newStaff, hostel_id: e.target.value })}
                />
                <input
                  className="form-control mb-2"
                  type="password"
                  placeholder="Password"
                  value={newStaff.password}
                  onChange={(e) => setNewStaff({ ...newStaff, password: e.target.value })}
                  required
                />
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" type="button" onClick={() => setShowAdd(false)}>Cancel</button>
                <button className="btn btn-primary" type="submit">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT MODAL */}
      {showEdit && editData && (
        <div className="modal show d-block" style={{ background: "#0005" }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Edit Staff</h5>
                <button className="btn-close" onClick={() => setShowEdit(false)} />
              </div>
              <div className="modal-body">
                <input
                  className="form-control mb-2"
                  value={editData.staff_name}
                  onChange={(e) => setEditData({ ...editData, staff_name: e.target.value })}
                />
                <input
                  className="form-control mb-2"
                  value={editData.role}
                  onChange={(e) => setEditData({ ...editData, role: e.target.value })}
                />
                <input
                  className="form-control mb-2"
                  value={editData.hostel_id || ""}
                  onChange={(e) => setEditData({ ...editData, hostel_id: e.target.value })}
                  placeholder="Hostel ID"
                />
                <input
                  className="form-control mb-2"
                  placeholder="Change Password"
                  value={editData.password}
                  onChange={(e) => setEditData({ ...editData, password: e.target.value })}
                />
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={handleEditSave}>Save</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ATTENDANCE MODAL */}
      {showAttendance && (
        <div className="modal show d-block" style={{ background: "#0005" }}>
          <div className="modal-dialog modal-xl modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header">
                <div className="d-flex align-items-center gap-3">
                  <h5 className="modal-title mb-0">Mark Attendance</h5>
                  <input
                    type="date"
                    className="form-control"
                    value={attendanceDate}
                    onChange={onChangeDate}
                    style={{ width: 200 }}
                  />
                </div>
                <button className="btn-close" onClick={() => setShowAttendance(false)} />
              </div>
              <div className="modal-body">
                {!attendanceDate ? (
                  <div className="text-muted">Select a date to start marking attendance.</div>
                ) : (
                  <div className="table-responsive">
                    <table className="table">
                      <thead>
                        <tr>
                          <th style={{width: "40%"}}>Name</th>
                          <th>Absent</th>
                          <th>Half Day</th>
                          <th>Present</th>
                        </tr>
                      </thead>
                      <tbody>
                        {staff.map((s) => {
                          const val = attendanceMap[s.staff_id] || ""; // "", "absent", "half-day", "present"
                          return (
                            <tr key={s.staff_id}>
                              <td>{s.staff_name}</td>
                              <td>
                                <input
                                  type="radio"
                                  name={`att_${s.staff_id}`}
                                  checked={val === "absent"}
                                  onChange={() => setStatus(s.staff_id, "absent")}
                                />
                              </td>
                              <td>
                                <input
                                  type="radio"
                                  name={`att_${s.staff_id}`}
                                  checked={val === "half-day"}
                                  onChange={() => setStatus(s.staff_id, "half-day")}
                                />
                              </td>
                              <td>
                                <input
                                  type="radio"
                                  name={`att_${s.staff_id}`}
                                  checked={val === "present"}
                                  onChange={() => setStatus(s.staff_id, "present")}
                                />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setShowAttendance(false)}>
                  Close
                </button>
                <button className="btn btn-dark" onClick={handleDownloadCSV}>
                  Download Report (CSV)
                </button>
                <button className="btn btn-success" onClick={handleAttendanceSave}>
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Staff;
