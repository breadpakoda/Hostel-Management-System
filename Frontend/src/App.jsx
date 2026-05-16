import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Header from './Component/Header';
import Dashboard from './Pages/Dashboard';
import Students from './Pages/Student';
import Room from './Pages/Room'; 
import Staff from './Pages/Staff';
import Fee from './Pages/Fee';
import Complaint from './Pages/Complaint';
import Visitor from './Pages/Visitor';
import StudentLog from './Pages/Student_log';

function App() {
  return (
    <Router>
      <Header />
      <div className="container mt-4">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/students" element={<Students />} />
          <Route path="/rooms" element={<Room />} /> 
          <Route path="/staff" element={<Staff />} /> 
          <Route path="/fees" element={<Fee />} /> 
          <Route path="/complaints" element={<Complaint />} /> 
          <Route path="/visitors" element={<Visitor />} /> 
          <Route path="/student_logs" element={<StudentLog />} /> 
        </Routes>
      </div>
    </Router>
  );
}

export default App;
