import React, { useEffect, useState } from "react";
import axios from "axios";

function Fee() {
  const [fees, setFees] = useState([]);
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState("");

  const [showAdd, setShowAdd] = useState(false);
  const [showEdit, setShowEdit] = useState(false);

  const [newFee, setNewFee] = useState({
    student_id: "",
    amount: "",
    pay_date: "",
    status: "pending",
  });

  const [selected, setSelected] = useState(null);
  const [error, setError] = useState("");

  // Fetch all fees
  const fetchFees = async () => {
    try {
      const res = await axios.get("http://localhost:5000/fee");
      setFees(res.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  // Fetch all students
  const fetchStudents = async () => {
    try {
      const res = await axios.get("http://localhost:5000/student");
      setStudents(res.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchFees();
    fetchStudents();
  }, []);

  // Search filter
  const filtered = fees.filter((f) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;

    const roll = f.roll_no?.toLowerCase() || "";
    const id = String(f.fee_id);

    return roll.includes(q) || id.includes(q);
  });

  // Add fee submit
  const handleAddSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!newFee.student_id || !newFee.amount) {
      setError("Student and amount required");
      return;
    }

    try {
      await axios.post("http://localhost:5000/fee", newFee);
      setShowAdd(false);
      setNewFee({ student_id: "", amount: "", pay_date: "", status: "pending" });
      fetchFees();
    } catch (err) {
      setError(err.response?.data?.error || "Failed to add fee");
    }
  };

  // Open edit modal
  const openEdit = (fee) => {
    setSelected({ ...fee });
    setShowEdit(true);
  };

  // Save edit
  const handleEditSave = async () => {
    try {
      const payload = {
        student_id: selected.student_id,
        amount: selected.amount,
        pay_date: selected.pay_date || null,
        status: selected.status,
      };

      await axios.put(`http://localhost:5000/fee/${selected.fee_id}`, payload);
      setShowEdit(false);
      setSelected(null);
      fetchFees();
    } catch (err) {
      setError("Failed to update transaction");
    }
  };

  // Delete fee
  const handleDelete = async (id) => {
    if (!window.confirm("Delete this transaction?")) return;
    try {
      await axios.delete(`http://localhost:5000/fee/${id}`);
      fetchFees();
    } catch (err) {
      console.error(err);
      alert("Failed to delete transaction");
    }
  };

  return (
    <>
      <div className="container py-4">
        {/* Header */}
        <div className="d-flex justify-content-between align-items-center mb-4">
          <div>
            <h2 className="fw-bold">Fee Management</h2>
            <p className="text-muted mb-0">All transactions & payments</p>
          </div>
          <button
            className="btn btn-primary rounded-pill"
            onClick={() => setShowAdd(true)}
          >
            + Add Fee
          </button>
        </div>

        {/* Search */}
        <div className="mb-3">
          <input
            className="form-control"
            placeholder="Search by roll no or transaction ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Table */}
        <div className="card shadow-sm">
          <div className="table-responsive">
            <table className="table table-hover mb-0">
              <thead className="table-light">
                <tr>
                  <th>ID</th>
                  <th>Roll No</th>
                  <th>Student</th>
                  <th>Amount</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="text-center py-4">
                      No transactions found
                    </td>
                  </tr>
                ) : (
                  filtered.map((f) => (
                    <tr key={f.fee_id}>
                      <td>{f.fee_id}</td>
                      <td>{f.roll_no || "-"}</td>
                      <td>{f.student_name || "-"}</td>
                      <td>₹{f.amount}</td>
                      <td>{f.pay_date || "-"}</td>
                      <td>
                        <span
                          className={`badge ${
                            f.status === "paid"
                              ? "bg-success"
                              : "bg-warning text-dark"
                          }`}
                        >
                          {f.status}
                        </span>
                      </td>
                      <td>
                        <button
                          className="btn btn-sm btn-outline-primary me-2"
                          onClick={() => openEdit(f)}
                        >
                          Edit
                        </button>
                        <button
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => handleDelete(f.fee_id)}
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
                  <h5 className="modal-title">Add Fee</h5>
                  <button
                    className="btn-close"
                    onClick={() => setShowAdd(false)}
                  />
                </div>
                <div className="modal-body">
                  {error && (
                    <div className="alert alert-danger py-2">{error}</div>
                  )}

                  <div className="mb-2">
                    <label className="form-label small">Student</label>
                    <select
                      className="form-select"
                      value={newFee.student_id}
                      onChange={(e) =>
                        setNewFee({ ...newFee, student_id: e.target.value })
                      }
                      required
                    >
                      <option value="">-- select --</option>
                      {students.map((s) => (
                        <option value={s.student_id} key={s.student_id}>
                          {s.roll_no} — {s.student_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="mb-2">
                    <label className="form-label small">Amount</label>
                    <input
                      className="form-control"
                      type="number"
                      value={newFee.amount}
                      onChange={(e) =>
                        setNewFee({ ...newFee, amount: e.target.value })
                      }
                      required
                    />
                  </div>

                  <div className="mb-2">
                    <label className="form-label small">Payment Date</label>
                    <input
                      className="form-control"
                      type="date"
                      value={newFee.pay_date}
                      onChange={(e) =>
                        setNewFee({ ...newFee, pay_date: e.target.value })
                      }
                    />
                  </div>

                  <div className="mb-2">
                    <label className="form-label small">Status</label>
                    <select
                      className="form-select"
                      value={newFee.status}
                      onChange={(e) =>
                        setNewFee({ ...newFee, status: e.target.value })
                      }
                    >
                      <option value="pending">Pending</option>
                      <option value="paid">Paid</option>
                    </select>
                  </div>
                </div>
                <div className="modal-footer">
                  <button
                    className="btn btn-secondary"
                    onClick={() => setShowAdd(false)}
                  >
                    Cancel
                  </button>
                  <button className="btn btn-primary" type="submit">
                    Add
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
                  <h5>Edit Fee</h5>
                  <button
                    className="btn-close"
                    onClick={() => setShowEdit(false)}
                  />
                </div>

                <div className="modal-body">
                  <div className="mb-2">
                    <label className="form-label small">Amount</label>
                    <input
                      className="form-control"
                      type="number"
                      value={selected.amount}
                      onChange={(e) =>
                        setSelected({ ...selected, amount: e.target.value })
                      }
                    />
                  </div>

                  <div className="mb-2">
                    <label className="form-label small">Payment Date</label>
                    <input
                      className="form-control"
                      type="date"
                      value={selected.pay_date || ""}
                      onChange={(e) =>
                        setSelected({ ...selected, pay_date: e.target.value })
                      }
                    />
                  </div>

                  <div className="mb-2">
                    <label className="form-label small">Status</label>
                    <select
                      className="form-select"
                      value={selected.status}
                      onChange={(e) =>
                        setSelected({ ...selected, status: e.target.value })
                      }
                    >
                      <option value="pending">Pending</option>
                      <option value="paid">Paid</option>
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
                    Save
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

export default Fee;
