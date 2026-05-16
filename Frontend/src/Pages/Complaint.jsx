import React, { useEffect, useState } from "react";
import axios from "axios";

function Complaint() {
  const [complaints, setComplaints] = useState([]);
  const [students, setStudents] = useState([]);
  const [staff, setStaff] = useState([]);
  const [search, setSearch] = useState("");

  const [showAdd, setShowAdd] = useState(false);
  const [showEdit, setShowEdit] = useState(false);

  const [newComplaint, setNewComplaint] = useState({
    student_id: "",
    staff_id: "",
    description: "",
  });

  const [selected, setSelected] = useState(null);
  const [error, setError] = useState("");

  // ---- Fetch Complaints ----
  const fetchComplaints = async () => {
    try {
      const res = await axios.get("http://localhost:5000/complaint");
      setComplaints(res.data || []);
    } catch (err) {
      console.error(err);
      setError("Failed to load complaints");
    }
  };

  // ---- Fetch Students ----
  const fetchStudents = async () => {
    try {
      const res = await axios.get("http://localhost:5000/student");
      setStudents(res.data || []);
    } catch (err) {
      console.error("Failed to load students");
    }
  };

  // ---- Fetch Staff ----
  const fetchStaff = async () => {
    try {
      const res = await axios.get("http://localhost:5000/staff");
      setStaff(res.data || []);
    } catch (err) {
      console.error("Failed to load staff");
    }
  };

  useEffect(() => {
    fetchComplaints();
    fetchStudents();
    fetchStaff();
  }, []);

  // ---- Filter Complaints ----
  const filtered = complaints.filter((c) => {
    const q = search.toLowerCase();
    return (
      c.description.toLowerCase().includes(q) ||
      c.student_name?.toLowerCase().includes(q) ||
      c.roll_no?.toLowerCase().includes(q) ||
      c.status.toLowerCase().includes(q)
    );
  });

  // ---- Add Complaint ----
  const handleAddSubmit = async (e) => {
    e.preventDefault();

    if (!newComplaint.student_id || !newComplaint.description) {
      setError("Student & Description required");
      return;
    }

    try {
      await axios.post("http://localhost:5000/complaint", newComplaint);
      setShowAdd(false);
      setNewComplaint({ student_id: "", staff_id: "", description: "" });
      fetchComplaints();
    } catch (err) {
      console.error(err);
      setError("Failed to add complaint");
    }
  };

  // ---- Edit Complaint ----
  const handleEditSave = async () => {
    if (!selected) return;

    try {
      await axios.put(
        `http://localhost:5000/complaint/${selected.complaint_id}`,
        {
          status: selected.status,
          staff_id: selected.staff_id,
        }
      );
      setShowEdit(false);
      setSelected(null);
      fetchComplaints();
    } catch (err) {
      console.error(err);
      setError("Failed to update complaint");
    }
  };

  // ---- Delete Complaint ----
  const handleDelete = async (id) => {
    if (!window.confirm("Delete this complaint?")) return;
    try {
      await axios.delete(`http://localhost:5000/complaint/${id}`);
      fetchComplaints();
    } catch (err) {
      console.error(err);
      setError("Failed to delete complaint");
    }
  };

  return (
    <div className="container py-4">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2 className="fw-bold">Complaint Management</h2>

        <button
          className="btn btn-primary"
          onClick={() => {
            setShowAdd(true);
            setError("");
          }}
        >
          + New Complaint
        </button>
      </div>

      {/* Search */}
      <input
        className="form-control mb-3"
        placeholder="Search by description, student name, roll number, or status..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {error && <div className="alert alert-danger">{error}</div>}

      {/* Complaints Table */}
      <div className="card shadow-sm">
        <div className="table-responsive">
          <table className="table table-hover mb-0">
            <thead className="table-light">
              <tr>
                <th>ID</th>
                <th>Student</th>
                <th>Description</th>
                <th>Status</th>
                <th>Staff</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center py-4">
                    No complaints found
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.complaint_id}>
                    <td>{c.complaint_id}</td>
                    <td>
                      {c.student_name} ({c.roll_no})
                    </td>
                    <td>{c.description}</td>

                    <td>
                      <span
                        className={
                          c.status === "open"
                            ? "badge bg-danger"
                            : c.status === "in_progress"
                            ? "badge bg-warning text-dark"
                            : "badge bg-success"
                        }
                      >
                        {c.status.replace("_", " ")}
                      </span>
                    </td>

                    <td>{c.staff_name || "Not Assigned"}</td>
                    <td>{c.created_at}</td>

                    <td>
                      <button
                        className="btn btn-sm btn-outline-primary me-2"
                        onClick={() => {
                          setSelected({ ...c });
                          setShowEdit(true);
                        }}
                      >
                        Edit
                      </button>

                      <button
                        className="btn btn-sm btn-outline-danger"
                        onClick={() => handleDelete(c.complaint_id)}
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

      {/* ------------------ ADD MODAL ------------------ */}
      {showAdd && (
        <div
          className="modal show d-block"
          style={{ background: "rgba(0,0,0,0.5)" }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <form className="modal-content" onSubmit={handleAddSubmit}>
              <div className="modal-header">
                <h5>Add Complaint</h5>
                <button
                  className="btn-close"
                  onClick={() => setShowAdd(false)}
                ></button>
              </div>

              <div className="modal-body">
                {/* Student */}
                <label className="form-label small">Student</label>
                <select
                  className="form-select mb-2"
                  value={newComplaint.student_id}
                  onChange={(e) =>
                    setNewComplaint({
                      ...newComplaint,
                      student_id: e.target.value,
                    })
                  }
                  required
                >
                  <option value="">-- select student --</option>
                  {students.map((s) => (
                    <option key={s.student_id} value={s.student_id}>
                      {s.student_name} ({s.roll_no})
                    </option>
                  ))}
                </select>

                {/* Staff */}
                <label className="form-label small">Assign Staff (optional)</label>
                <select
                  className="form-select mb-2"
                  value={newComplaint.staff_id}
                  onChange={(e) =>
                    setNewComplaint({
                      ...newComplaint,
                      staff_id: e.target.value,
                    })
                  }
                >
                  <option value="">-- none --</option>
                  {staff.map((st) => (
                    <option key={st.staff_id} value={st.staff_id}>
                      {st.staff_name} ({st.role})
                    </option>
                  ))}
                </select>

                {/* Description */}
                <label className="form-label small">Description</label>
                <textarea
                  className="form-control"
                  rows="3"
                  value={newComplaint.description}
                  onChange={(e) =>
                    setNewComplaint({
                      ...newComplaint,
                      description: e.target.value,
                    })
                  }
                  required
                ></textarea>
              </div>

              <div className="modal-footer">
                <button className="btn btn-secondary" type="button" onClick={() => setShowAdd(false)}>
                  Cancel
                </button>
                <button className="btn btn-primary" type="submit">
                  Add Complaint
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ------------------ EDIT MODAL ------------------ */}
      {showEdit && selected && (
        <div
          className="modal show d-block"
          style={{ background: "rgba(0,0,0,0.5)" }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header">
                <h5>Edit Complaint #{selected.complaint_id}</h5>
                <button
                  className="btn-close"
                  onClick={() => {
                    setShowEdit(false);
                    setSelected(null);
                  }}
                ></button>
              </div>

              <div className="modal-body">
                <label className="form-label small">Status</label>
                <select
                  className="form-select mb-2"
                  value={selected.status}
                  onChange={(e) =>
                    setSelected({ ...selected, status: e.target.value })
                  }
                >
                  <option value="open">Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                </select>

                <label className="form-label small">
                  Assign/Reassign Staff (optional)
                </label>
                <select
                  className="form-select"
                  value={selected.staff_id || ""}
                  onChange={(e) =>
                    setSelected({ ...selected, staff_id: e.target.value })
                  }
                >
                  <option value="">-- none --</option>
                  {staff.map((st) => (
                    <option key={st.staff_id} value={st.staff_id}>
                      {st.staff_name} ({st.role})
                    </option>
                  ))}
                </select>
              </div>

              <div className="modal-footer">
                <button
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowEdit(false);
                    setSelected(null);
                  }}
                >
                  Cancel
                </button>
                <button className="btn btn-primary" onClick={handleEditSave}>
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Complaint;
