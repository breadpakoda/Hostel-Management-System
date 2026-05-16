import React, { useEffect, useState } from "react";
import axios from "axios";

function StudentLog() {
  const [logs, setLogs] = useState([]);
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState("");

  const [showView, setShowView] = useState(false);
  const [showAdd, setShowAdd] = useState(false);

  const [selectedStudent, setSelectedStudent] = useState(null);
  const [logList, setLogList] = useState([]);

  const [newLog, setNewLog] = useState({
    student_id: "",
    status: "checkin",
  });

  const [error, setError] = useState("");

  // Fetch all students for dropdown + searching logs
  const fetchStudents = async () => {
    try {
      const res = await axios.get("http://localhost:5000/student");
      setStudents(res.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  // Fetch all logs (all students)
  const fetchAllLogs = async () => {
    try {
      const res = await axios.get("http://localhost:5000/studentlog");
      setLogs(res.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  // Fetch logs of a single student
  const fetchStudentLogs = async (student) => {
    try {
      const res = await axios.get(
        `http://localhost:5000/student/${student.student_id}/logs`
      );
      setSelectedStudent(student);
      setLogList(res.data);
      setShowView(true);
    } catch (err) {
      console.error(err);
      alert("Failed to fetch logs");
    }
  };

  // Add new log
  const handleAddSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!newLog.student_id) {
      setError("Please select a student");
      return;
    }

    try {
      await axios.post("http://localhost:5000/studentlog", newLog);
      setShowAdd(false);
      setNewLog({ student_id: "", status: "checkin" });
      fetchAllLogs();
    } catch (err) {
      console.error(err);
      setError("Failed to add log");
    }
  };

  // Delete a log
  const deleteLog = async (log_id) => {
    if (!window.confirm("Delete this log entry?")) return;
    try {
      await axios.delete(`http://localhost:5000/studentlog/${log_id}`);
      fetchAllLogs();
    } catch (err) {
      console.error(err);
      alert("Failed to delete");
    }
  };

  useEffect(() => {
    fetchStudents();
    fetchAllLogs();
  }, []);

  // Filter logs by student name or roll
  const filtered = logs.filter((l) => {
    const s = search.toLowerCase();
    return (
      l.student_name?.toLowerCase().includes(s) ||
      l.roll_no?.toLowerCase().includes(s)
    );
  });

  return (
    <div className="container-fluid py-4">
      {/* Header */}
      <div className="row align-items-center mb-4">
        <div className="col">
          <h1 className="fw-bold">Student Logs</h1>
          <p className="text-muted">Check-in / Check-out logs of all students</p>
        </div>
        <div className="col text-end">
          <button
            className="btn btn-primary rounded-pill"
            onClick={() => {
              setShowAdd(true);
              setError("");
            }}
          >
            + Add Log
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="row mb-3">
        <div className="col-md-6">
          <input
            className="form-control"
            placeholder="Search by student name or roll no..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Table */}
      <div className="card shadow-sm">
        <div className="table-responsive">
          <table className="table table-hover mb-0">
            <thead className="table-light">
              <tr>
                <th>Log ID</th>
                <th>Student</th>
                <th>Roll No</th>
                <th>Status</th>
                <th>Time</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center py-4">
                    No logs found
                  </td>
                </tr>
              ) : (
                filtered.map((l) => (
                  <tr key={l.log_id}>
                    <td>{l.log_id}</td>
                    <td>{l.student_name}</td>
                    <td>{l.roll_no}</td>
                    <td>{l.status}</td>
                    <td>{l.log_time}</td>
                    <td>
                      <button
                        className="btn btn-sm btn-outline-secondary me-2"
                        onClick={() =>
                          fetchStudentLogs({
                            student_id: l.student_id,
                            student_name: l.student_name,
                          })
                        }
                      >
                        View Logs
                      </button>
                      <button
                        className="btn btn-sm btn-outline-danger"
                        onClick={() => deleteLog(l.log_id)}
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

      {/* View Logs Modal */}
      {showView && selectedStudent && (
        <div
          className="modal show d-block"
          style={{ background: "rgba(0,0,0,0.5)" }}
        >
          <div className="modal-dialog modal-lg modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header">
                <h5>
                  Logs for: {selectedStudent.student_name} (ID:
                  {selectedStudent.student_id})
                </h5>
                <button
                  className="btn-close"
                  onClick={() => setShowView(false)}
                />
              </div>

              <div className="modal-body">
                {logList.length === 0 ? (
                  <p>No logs found</p>
                ) : (
                  <ul className="list-group">
                    {logList.map((log) => (
                      <li className="list-group-item" key={log.log_id}>
                        <strong>{log.status}</strong> — {log.log_time}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="modal-footer">
                <button
                  className="btn btn-secondary"
                  onClick={() => setShowView(false)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Log Modal */}
      {showAdd && (
        <div className="modal show d-block" style={{ background: "rgba(0,0,0,0.5)" }}>
          <div className="modal-dialog modal-dialog-centered">
            <form className="modal-content" onSubmit={handleAddSubmit}>
              <div className="modal-header">
                <h5>Add Student Log</h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowAdd(false)}
                />
              </div>

              <div className="modal-body">
                {error && <div className="alert alert-danger">{error}</div>}

                <label className="form-label small">Select Student</label>
                <select
                  className="form-select mb-3"
                  value={newLog.student_id}
                  onChange={(e) =>
                    setNewLog({ ...newLog, student_id: e.target.value })
                  }
                >
                  <option value="">-- select --</option>
                  {students.map((s) => (
                    <option key={s.student_id} value={s.student_id}>
                      {s.student_name} — {s.roll_no}
                    </option>
                  ))}
                </select>

                <label className="form-label small">Status</label>
                <select
                  className="form-select"
                  value={newLog.status}
                  onChange={(e) =>
                    setNewLog({ ...newLog, status: e.target.value })
                  }
                >
                  <option value="checkin">Check-in</option>
                  <option value="checkout">Check-out</option>
                </select>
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
                  Save Log
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default StudentLog;
