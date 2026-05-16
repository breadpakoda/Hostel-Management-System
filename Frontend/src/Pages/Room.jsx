import React, { useEffect, useState } from "react";
import axios from "axios";

const ROOM_TYPES = [
  "Double",
  "Triple",
  "Double Bathroom",
  "Triple Bathroom",
  "Double AC",
  "Triple AC",
  "Double Cooler",
  "Triple Cooler",
];

function Room() {
  const [rooms, setRooms] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");

  const [newRoom, setNewRoom] = useState({ room_number: "", room_type: "" });
  const [editRoom, setEditRoom] = useState(null);

  const fetchRooms = async () => {
    try {
      setLoading(true);
      const res = await axios.get("http://localhost:5000/room");
      setRooms(Array.isArray(res.data) ? res.data : []);
    } catch {
      setMsg("Failed to load rooms");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRooms();
  }, []);

  const filtered = rooms.filter((r) => {
    const q = search.toLowerCase();
    return (
      r.room_number.toLowerCase().includes(q) ||
      r.room_type.toLowerCase().includes(q)
    );
  });

  const addRoom = async (e) => {
    e.preventDefault();
    try {
      await axios.post("http://localhost:5000/room", newRoom);
      setNewRoom({ room_number: "", room_type: "" });
      fetchRooms();
      setMsg("Room added!");
    } catch (err) {
      setMsg(err.response?.data?.error || "Failed to add room");
    }
  };

  const updateRoom = async (e) => {
    e.preventDefault();
    try {
      await axios.put(
        `http://localhost:5000/room/${editRoom.room_id}`,
        editRoom
      );
      setEditRoom(null);
      fetchRooms();
    } catch (err) {
      setMsg(err.response?.data?.error || "Failed to update room");
    }
  };

  const deleteRoom = async (id) => {
    if (!window.confirm("Delete this room?")) return;

    try {
      await axios.delete(`http://localhost:5000/room/${id}`);
      fetchRooms();
    } catch (err) {
      const errData = err.response?.data;

      if (errData?.students) {
        const list = errData.students
          .map((s) => `${s.student_name} (${s.roll_no})`)
          .join("\n");

        const ok = window.confirm(
          `Room has students:\n\n${list}\n\nForce delete?`
        );
        if (!ok) return;

        // FORCE DELETE
        await axios.delete(`http://localhost:5000/room/${id}?force=true`);
        fetchRooms();
        return;
      }

      setMsg(errData?.error || "Delete failed");
    }
  };

  return (
    <div className="container mt-4">
      <h2 className="fw-bold">Room Management</h2>

      {msg && <div className="alert alert-info">{msg}</div>}

      {/* SEARCH */}
      <input
        className="form-control mb-3"
        placeholder="Search room..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {/* ADD ROOM */}
      <div className="card p-3 mb-4">
        <h5>Add Room</h5>
        <form className="row g-2" onSubmit={addRoom}>
          <div className="col-md-4">
            <input
              className="form-control"
              placeholder="Room Number"
              value={newRoom.room_number}
              onChange={(e) =>
                setNewRoom({ ...newRoom, room_number: e.target.value })
              }
              required
            />
          </div>

          <div className="col-md-4">
            <select
              className="form-select"
              value={newRoom.room_type}
              onChange={(e) =>
                setNewRoom({ ...newRoom, room_type: e.target.value })
              }
              required
            >
              <option value="">Select Type</option>
              {ROOM_TYPES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </div>

          <div className="col-md-4">
            <button className="btn btn-primary w-100">Add Room</button>
          </div>
        </form>
      </div>

      {/* EDIT ROOM */}
      {editRoom && (
        <div className="card p-3 mb-4">
          <h5>Edit Room {editRoom.room_number}</h5>
          <form className="row g-2" onSubmit={updateRoom}>
            <div className="col-md-4">
              <input
                className="form-control"
                value={editRoom.room_number}
                onChange={(e) =>
                  setEditRoom({ ...editRoom, room_number: e.target.value })
                }
              />
            </div>

            <div className="col-md-4">
              <select
                className="form-select"
                value={editRoom.room_type}
                onChange={(e) =>
                  setEditRoom({ ...editRoom, room_type: e.target.value })
                }
              >
                {ROOM_TYPES.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </div>

            <div className="col-md-4">
              <button className="btn btn-warning w-100">Save</button>
            </div>
          </form>
        </div>
      )}

      {/* ROOM CARDS */}
      <div className="row g-3">
        {loading ? (
          <p>Loading...</p>
        ) : (
          filtered.map((room) => (
            <div className="col-md-4" key={room.room_id}>
              <div className="card p-3 shadow-sm">
                <h5>{room.room_number}</h5>
                <p className="text-muted">{room.room_type}</p>

                <p>
                  Capacity: <strong>{room.capacity}</strong>
                </p>
                <p>
                  Occupied: <strong>{room.occupied}</strong>
                </p>

                <p>
                  Status:{" "}
                  <span
                    className={`badge ${
                      room.room_status === "occupied"
                        ? "bg-danger"
                        : room.room_status === "partial"
                        ? "bg-warning"
                        : "bg-success"
                    }`}
                  >
                    {room.room_status}
                  </span>
                </p>

                {/* STUDENTS */}
                {room.students?.length > 0 && (
                  <div>
                    <strong>Students:</strong>
                    <ul>
                      {room.students.map((s) => (
                        <li key={s.student_id}>
                          {s.student_name} ({s.roll_no})
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="d-flex gap-2 mt-3">
                  <button
                    className="btn btn-sm btn-outline-secondary"
                    onClick={() => setEditRoom(room)}
                  >
                    Edit
                  </button>

                  <button
                    className="btn btn-sm btn-outline-danger"
                    onClick={() => deleteRoom(room.room_id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default Room;
