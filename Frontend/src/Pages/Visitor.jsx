// src/Pages/Visitor.jsx
import React, { useEffect, useState } from "react";
import axios from "axios";

function Visitor() {
  const [visitors, setVisitors] = useState([]);
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState("");

  const [showAdd, setShowAdd] = useState(false);
  const [newVisitor, setNewVisitor] = useState({
    student_id: "",
    visitor_name: "",
    checkin_time: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  /* ---------------------------
        FETCH VISITORS + STUDENTS
  ---------------------------- */
  const fetchVisitors = async () => {
    try {
      setLoading(true);
      const res = await axios.get("http://localhost:5000/visitor");
      setVisitors(res.data || []);
    } catch (err) {
      console.log(err);
      setError("Failed to load visitors");
    } finally {
      setLoading(false);
    }
  };

  const fetchStudents = async () => {
    try {
      const res = await axios.get("http://localhost:5000/student");
      setStudents(res.data || []);
    } catch (err) {
      console.log(err);
    }
  };

  useEffect(() => {
    fetchVisitors();
    fetchStudents();
  }, []);

  /* ---------------------------
           ADD VISITOR
  ---------------------------- */
  const handleAddSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!newVisitor.student_id || !newVisitor.visitor_name) {
      setError("All fields are required");
      return;
    }

    try {
      await axios.post("http://localhost:5000/visitor", newVisitor);
      setShowAdd(false);
      setNewVisitor({ student_id: "", visitor_name: "", checkin_time: "" });
      fetchVisitors();
    } catch (err) {
      console.log(err);
      setError("Failed to add visitor");
    }
  };

  /* ---------------------------
          MARK CHECKOUT
  ---------------------------- */
  const handleCheckout = async (id) => {
    try {
      await axios.put(`http://localhost:5000/visitor/${id}/checkout`);
      fetchVisitors();
    } catch (err) {
      console.log(err);
      alert("Failed to update checkout");
    }
  };

  /* ---------------------------
              DELETE
  ---------------------------- */
  const handleDelete = async (id) => {
    if (!window.confirm("Delete this visitor entry?")) return;

    try {
      await axios.delete(`http://localhost:5000/visitor/${id}`);
      fetchVisitors();
    } catch (err) {
      console.log(err);
      alert("Failed to delete visitor");
    }
  };

  /* ---------------------------
          SEARCH FILTER
  ---------------------------- */
  const filtered = visitors.filter((v) => {
    const q = search.toLowerCase();
    return (
      v.visitor_name.toLowerCase().includes(q) ||
      v.student_name?.toLowerCase().includes(q) ||
      v.roll_no?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="container-fluid py-4">

      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-3">
        <div>
          <h2 className="fw-bold">Visitor Management</h2>
          <p className="text-muted mb-0">Track visitors entering and leaving the hostel</p>
        </div>

        <button className="btn btn-primary rounded-pill" onClick={() => setShowAdd(true)}>
          + Add Visitor
        </button>
      </div>

      {/* Search */}
      <div className="row mb-3">
        <div className="col-md-6">
          <input
            className="form-control"
            placeholder="Search by student or visitor name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {/* Visitor Table */}
      <div className="card shadow-sm">
        <div className="table-responsive">
          <table className="table table-hover mb-0">
            <thead className="table-light">
              <tr>
                <th>ID</th>
                <th>Visitor Name</th>
                <th>Student</th>
                <th>Roll No</th>
                <th>Check-in</th>
                <th>Check-out</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" className="text-center py-4">Loading...</td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center py-4">No visitors found</td>
                </tr>
              ) : (
                filtered.map((v) => (
                  <tr key={v.visitor_id}>
                    <td>{v.visitor_id}</td>
                    <td>{v.visitor_name}</td>
                    <td>{v.student_name}</td>
                    <td>{v.roll_no}</td>
                    <td>{v.checkin_time}</td>
                    <td>{v.checkout_time || "—"}</td>
                    <td>
                      {!v.checkout_time && (
                        <button
                          className="btn btn-sm btn-success me-2"
                          onClick={() => handleCheckout(v.visitor_id)}
                        >
                          Checkout
                        </button>
                      )}

                      <button
                        className="btn btn-sm btn-outline-danger"
                        onClick={() => handleDelete(v.visitor_id)}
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

      {/* Add Visitor Modal */}
      {showAdd && (
        <div className="modal show d-block" style={{ background: "rgba(0,0,0,0.5)" }}>
          <div className="modal-dialog modal-dialog-centered">
            <form className="modal-content" onSubmit={handleAddSubmit}>
              <div className="modal-header">
                <h5 className="modal-title">Add Visitor</h5>
                <button type="button" className="btn-close" onClick={() => setShowAdd(false)} />
              </div>

              <div className="modal-body">
                <div className="mb-3">
                  <label className="form-label">Visitor Name</label>
                  <input
                    className="form-control"
                    value={newVisitor.visitor_name}
                    onChange={(e) =>
                      setNewVisitor({ ...newVisitor, visitor_name: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label">Assign to Student</label>
                  <select
                    className="form-select"
                    value={newVisitor.student_id}
                    onChange={(e) =>
                      setNewVisitor({ ...newVisitor, student_id: e.target.value })
                    }
                    required
                  >
                    <option value="">Select student</option>
                    {students.map((s) => (
                      <option key={s.student_id} value={s.student_id}>
                        {s.student_name} ({s.roll_no})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="mb-3">
                  <label className="form-label">Check-in Time</label>
                  <input
                    type="datetime-local"
                    className="form-control"
                    value={newVisitor.checkin_time}
                    onChange={(e) =>
                      setNewVisitor({ ...newVisitor, checkin_time: e.target.value })
                    }
                    required
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setShowAdd(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Add Visitor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

export default Visitor;
