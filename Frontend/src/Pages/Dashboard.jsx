// src/Pages/Dashboard.jsx
import React, { useEffect, useState } from "react";
import axios from "axios";

function Dashboard() {
  const [stats, setStats] = useState({
    totalStudents: 0,
    totalStaff: 0,
    totalRooms: 0,
    occupiedRooms: 0,
    vacantRooms: 0,
    totalComplaints: 0,
    openComplaints: 0,
    resolvedComplaints: 0,
  });

  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [studentsRes, roomsRes, staffRes, complaintsRes] = await Promise.all([
        axios.get("http://localhost:5000/student"),
        axios.get("http://localhost:5000/room"),
        axios.get("http://localhost:5000/staff"),
        axios.get("http://localhost:5000/complaint"),
      ]);

      const students = studentsRes.data || [];
      const rooms = roomsRes.data || [];
      const staff = staffRes.data || [];
      const complaints = complaintsRes.data || [];

      const occupied = rooms.filter((r) => r.room_status === "occupied").length;
      const vacant = rooms.filter((r) => r.room_status === "vacant").length;

      const openC = complaints.filter((c) => c.status === "open").length;
      const resolvedC = complaints.filter((c) => c.status === "resolved").length;

      setStats({
        totalStudents: students.length,
        totalStaff: staff.length,
        totalRooms: rooms.length,
        occupiedRooms: occupied,
        vacantRooms: vacant,
        totalComplaints: complaints.length,
        openComplaints: openC,
        resolvedComplaints: resolvedC,
      });
    } catch (err) {
      console.error("Dashboard data fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  if (loading) return <div className="text-center mt-5">Loading...</div>;

  return (
    <div className="container py-4">
      <h1 className="fw-bold mb-3">Dashboard</h1>
      <p className="text-muted">Overview of Hostel Management System</p>

      <div className="row g-4 mt-3">
        {/* STUDENTS */}
        <div className="col-md-3">
          <div className="card shadow-sm border-0 p-3">
            <h5>Total Students</h5>
            <h2 className="text-primary">{stats.totalStudents}</h2>
          </div>
        </div>

        {/* STAFF */}
        <div className="col-md-3">
          <div className="card shadow-sm border-0 p-3">
            <h5>Total Staff</h5>
            <h2 className="text-success">{stats.totalStaff}</h2>
          </div>
        </div>

        {/* TOTAL ROOMS */}
        <div className="col-md-3">
          <div className="card shadow-sm border-0 p-3">
            <h5>Total Rooms</h5>
            <h2 className="text-dark">{stats.totalRooms}</h2>
          </div>
        </div>

        {/* OCCUPIED ROOMS */}
        <div className="col-md-3">
          <div className="card shadow-sm border-0 p-3">
            <h5>Occupied Rooms</h5>
            <h2 className="text-danger">{stats.occupiedRooms}</h2>
          </div>
        </div>

        {/* VACANT ROOMS */}
        <div className="col-md-3">
          <div className="card shadow-sm border-0 p-3">
            <h5>Vacant Rooms</h5>
            <h2 className="text-success">{stats.vacantRooms}</h2>
          </div>
        </div>

        {/* TOTAL COMPLAINTS */}
        <div className="col-md-3">
          <div className="card shadow-sm border-0 p-3">
            <h5>Total Complaints</h5>
            <h2 className="text-warning">{stats.totalComplaints}</h2>
          </div>
        </div>

        {/* OPEN COMPLAINTS */}
        <div className="col-md-3">
          <div className="card shadow-sm border-0 p-3">
            <h5>Open Complaints</h5>
            <h2 className="text-danger">{stats.openComplaints}</h2>
          </div>
        </div>

        {/* RESOLVED COMPLAINTS */}
        <div className="col-md-3">
          <div className="card shadow-sm border-0 p-3">
            <h5>Resolved Complaints</h5>
            <h2 className="text-success">{stats.resolvedComplaints}</h2>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
