import React from "react";
import { NavLink } from "react-router-dom";

function Header() {
  return (
    <nav className="navbar navbar-expand-lg navbar-light bg-white shadow-sm py-2">
      <div className="container-fluid">

        {/* Brand / Title */}
        <span className="navbar-brand fw-bold fs-4 text-primary">
          HMS Portal
        </span>

        {/* Toggler for mobile */}
        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#navbarNav"
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        {/* Navbar Items */}
        <div className="collapse navbar-collapse justify-content-center" id="navbarNav">
          <ul className="navbar-nav d-flex flex-row gap-4">

            {[
              { to: "/", label: "Dashboard" },
              { to: "/students", label: "Students" },
              { to: "/rooms", label: "Rooms" },
              { to: "/staff", label: "Staff" },
              { to: "/fees", label: "Fees" },
              { to: "/complaints", label: "Complaints" },
              { to: "/visitors", label: "Visitors" },
              { to: "/student_logs", label: "Student Logs" },
            ].map((item) => (
              <li className="nav-item" key={item.to}>
                <NavLink
                  to={item.to}
                  className={({ isActive }) =>
                    `nav-link px-2 ${
                      isActive
                        ? "fw-semibold text-primary border-bottom border-2 border-primary"
                        : "text-dark"
                    }`
                  }
                  style={{ fontSize: "15.5px" }}
                >
                  {item.label}
                </NavLink>
              </li>
            ))}

          </ul>
        </div>
      </div>
    </nav>
  );
}

export default Header;
