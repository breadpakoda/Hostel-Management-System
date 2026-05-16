// src/Pages/Student.jsx
import React, { useEffect, useState } from "react";
import axios from "axios";

function Student() {
  const [students, setStudents] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [showEdit, setShowEdit] = useState(false);

  const [newStudent, setNewStudent] = useState({
    student_name: "",
    contact_no: "",
    email: "",
    roll_no: "",
    password: "",
    room_id: "",
  });

  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Fetch students
  const fetchStudents = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await axios.get("http://localhost:5000/student");
      setStudents(res.data || []);
    } catch (err) {
      console.error(err);
      setError("Failed to fetch students");
    } finally {
      setLoading(false);
    }
  };

  // Fetch rooms WITH room_number
  const fetchRooms = async () => {
    try {
      const res = await axios.get("http://localhost:5000/room");
      setRooms(res.data || []);
    } catch (err) {
      console.error("Failed to load rooms", err);
    }
  };

  useEffect(() => {
    fetchRooms();
    fetchStudents();
  }, []);

  // Filter search
  const filtered = students.filter((s) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      s.student_name?.toLowerCase().includes(q) ||
      s.roll_no?.toLowerCase().includes(q)
    );
  });

  /* -------------------------
        ADD STUDENT
  -------------------------*/
  const handleAddSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!newStudent.student_name || !newStudent.roll_no || !newStudent.email) {
      setError("Name, Roll No and Email required");
      return;
    }
    if (!newStudent.room_id) {
      setError("Please select a room");
      return;
    }

    try {
      const payload = { ...newStudent, room_id: Number(newStudent.room_id) };
      await axios.post("http://localhost:5000/student", payload);

      setShowAdd(false);
      setNewStudent({
        student_name: "",
        contact_no: "",
        email: "",
        roll_no: "",
        password: "",
        room_id: "",
      });

      await fetchRooms();
      await fetchStudents();
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || "Failed to add student");
    }
  };

  /* -------------------------
        EDIT STUDENT
  -------------------------*/
  const openEdit = (s) => {
    setSelected({ ...s });
    setShowEdit(true);
  };

  const handleEditSave = async () => {
    setError("");
    if (!selected) return;

    if (!selected.student_name || !selected.roll_no || !selected.email) {
      setError("Name, Roll No and Email required");
      return;
    }

    try {
      const payload = {
        student_name: selected.student_name,
        contact_no: selected.contact_no || "",
        email: selected.email,
        roll_no: selected.roll_no,
        password: selected.password || "",
        room_id: selected.room_id ? Number(selected.room_id) : null,
      };

      await axios.put(
        `http://localhost:5000/student/${selected.student_id}`,
        payload
      );

      setShowEdit(false);
      setSelected(null);

      await fetchRooms();
      await fetchStudents();
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || "Failed to update student");
    }
  };

  /* -------------------------
        DELETE STUDENT
  -------------------------*/
  const handleDelete = async (id) => {
    if (!window.confirm("Delete this student?")) return;
    try {
      await axios.delete(`http://localhost:5000/student/${id}`);
      await fetchRooms();
      await fetchStudents();
    } catch (err) {
      console.error(err);
      setError("Failed to delete student");
    }
  };

  /* -------------------------
           LOGS
  -------------------------*/
  const handleLogs = async (id, name) => {
    try {
      const res = await axios.get(`http://localhost:5000/student/${id}/logs`);
      const logs = res.data;

      if (!logs || logs.length === 0) {
        alert(`No logs for ${name}`);
      } else {
        alert(
          `Logs for ${name}:\n\n` +
            logs
              .map(
                (l) =>
                  `${l.status} — ${new Date(l.log_time).toLocaleString()}`
              )
              .join("\n")
        );
      }
    } catch (err) {
      console.error(err);
      alert("Failed to fetch logs");
    }
  };

  return (
    <>
      <div className="container-fluid py-4">
        {/* Header */}
        <div className="row align-items-center mb-4">
          <div className="col">
            <h1 className="fw-bold">Student Management</h1>
            <p className="text-muted">Manage student records and information</p>
          </div>
          <div className="col text-end">
            <button
              className="btn btn-primary rounded-pill"
              onClick={() => {
                setShowAdd(true);
                setError("");
              }}
            >
              + Add student
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="row mb-3">
          <div className="col-md-6">
            <input
              className="form-control"
              placeholder="Search by name or roll no..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}

        {/* Table */}
        <div className="card shadow-sm">
          <div className="table-responsive">
            <table className="table table-hover mb-0">
              <thead className="table-light">
                <tr>
                  <th>ID</th>
                  <th>Room</th>
                  <th>Name</th>
                  <th>Contact</th>
                  <th>Email</th>
                  <th>Roll No</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="7" className="text-center py-4">
                      Loading...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="text-center py-4">
                      No students found
                    </td>
                  </tr>
                ) : (
                  filtered.map((s) => (
                    <tr key={s.student_id}>
                      <td>{s.student_id}</td>

                      {/* SHOW ROOM NUMBER */}
                      <td>
                        {s.room_number
                          ? `${s.room_number} (${s.room_type})`
                          : "—"}
                      </td>

                      <td>{s.student_name}</td>
                      <td>{s.contact_no}</td>
                      <td>{s.email}</td>
                      <td>{s.roll_no}</td>

                      <td>
                        <button
                          className="btn btn-sm btn-outline-primary me-2"
                          onClick={() => openEdit(s)}
                        >
                          Edit
                        </button>

                        <button
                          className="btn btn-sm btn-outline-secondary me-2"
                          onClick={() =>
                            handleLogs(s.student_id, s.student_name)
                          }
                        >
                          Logs
                        </button>

                        <button
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => handleDelete(s.student_id)}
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

        {/* Add Modal */}
        {showAdd && (
          <div
            className="modal show d-block"
            style={{ background: "rgba(0,0,0,0.5)" }}
          >
            <div className="modal-dialog modal-dialog-centered">
              <form className="modal-content" onSubmit={handleAddSubmit}>
                <div className="modal-header">
                  <h5 className="modal-title">Add Student</h5>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setShowAdd(false)}
                  />
                </div>

                <div className="modal-body">
                  <div className="mb-2">
                    <label className="form-label small">Name</label>
                    <input
                      className="form-control"
                      value={newStudent.student_name}
                      onChange={(e) =>
                        setNewStudent({
                          ...newStudent,
                          student_name: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="mb-2">
                    <label className="form-label small">Contact No</label>
                    <input
                      className="form-control"
                      value={newStudent.contact_no}
                      onChange={(e) =>
                        setNewStudent({
                          ...newStudent,
                          contact_no: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="mb-2">
                    <label className="form-label small">Email</label>
                    <input
                      className="form-control"
                      value={newStudent.email}
                      onChange={(e) =>
                        setNewStudent({ ...newStudent, email: e.target.value })
                      }
                    />
                  </div>

                  <div className="mb-2">
                    <label className="form-label small">Roll No</label>
                    <input
                      className="form-control"
                      value={newStudent.roll_no}
                      onChange={(e) =>
                        setNewStudent({
                          ...newStudent,
                          roll_no: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="mb-2">
                    <label className="form-label small">Password</label>
                    <input
                      className="form-control"
                      type="password"
                      value={newStudent.password}
                      onChange={(e) =>
                        setNewStudent({
                          ...newStudent,
                          password: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="mb-2">
                    <label className="form-label small">Room</label>
                    <select
                      className="form-select"
                      value={newStudent.room_id}
                      onChange={(e) =>
                        setNewStudent({
                          ...newStudent,
                          room_id: e.target.value,
                        })
                      }
                    >
                      <option value="">-- select room --</option>

                      {rooms.map((r) => (
                        <option key={r.room_id} value={r.room_id}>
                          {r.room_number} — {r.room_type} — capacity:{" "}
                          {r.capacity} — {r.room_status}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setShowAdd(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Save Student
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Edit Modal */}
        {showEdit && selected && (
          <div
            className="modal show d-block"
            style={{ background: "rgba(0,0,0,0.5)" }}
          >
            <div className="modal-dialog modal-dialog-centered">
              <div className="modal-content">
                <div className="modal-header">
                  <h5 className="modal-title">Edit Student</h5>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setShowEdit(false)}
                  />
                </div>

                <div className="modal-body">
                  <div className="mb-2">
                    <label className="form-label small">Name</label>
                    <input
                      className="form-control"
                      value={selected.student_name || ""}
                      onChange={(e) =>
                        setSelected({
                          ...selected,
                          student_name: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="mb-2">
                    <label className="form-label small">Contact No</label>
                    <input
                      className="form-control"
                      value={selected.contact_no || ""}
                      onChange={(e) =>
                        setSelected({
                          ...selected,
                          contact_no: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="mb-2">
                    <label className="form-label small">Email</label>
                    <input
                      className="form-control"
                      value={selected.email || ""}
                      onChange={(e) =>
                        setSelected({ ...selected, email: e.target.value })
                      }
                    />
                  </div>

                  <div className="mb-2">
                    <label className="form-label small">Roll No</label>
                    <input
                      className="form-control"
                      value={selected.roll_no || ""}
                      onChange={(e) =>
                        setSelected({
                          ...selected,
                          roll_no: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="mb-2">
                    <label className="form-label small">Password</label>
                    <input
                      className="form-control"
                      type="password"
                      value={selected.password || ""}
                      onChange={(e) =>
                        setSelected({
                          ...selected,
                          password: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="mb-2">
                    <label className="form-label small">Room</label>
                    <select
                      className="form-select"
                      value={selected.room_id || ""}
                      onChange={(e) =>
                        setSelected({
                          ...selected,
                          room_id: e.target.value,
                        })
                      }
                    >
                      <option value="">-- no room --</option>

                      {rooms.map((r) => (
                        <option key={r.room_id} value={r.room_id}>
                          {r.room_number} — {r.room_type} — capacity:{" "}
                          {r.capacity} — {r.room_status}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="modal-footer">
                  <button
                    className="btn btn-secondary"
                    onClick={() => setShowEdit(false)}
                  >
                    Cancel
                  </button>
                  <button className="btn btn-primary" onClick={handleEditSave}>
                    Save changes
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

export default Student;
