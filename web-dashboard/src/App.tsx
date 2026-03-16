import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import CreateEvent from './pages/CreateEvent';
import QRScanner from './pages/QRScanner';
import Onboarding from './pages/Onboarding';
import AdminPanel from './pages/AdminPanel';
import EventDetail from './pages/EventDetail';

// Protected Route wrapper
const PrivateRoute = ({ children }: { children: React.ReactNode }) => {
  const token = localStorage.getItem('token');
  if (!token) return <Navigate to="/login" replace />;
  
  return (
    <div className="app-container">
      <Sidebar />
      <main className="main-content">
        {children}
      </main>
    </div>
  );
};

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/venue-setup" element={<Onboarding />} />
        <Route path="/" element={
          <PrivateRoute>
             <Dashboard />
          </PrivateRoute>
        } />
        <Route path="/events/new" element={
          <PrivateRoute>
             <CreateEvent />
          </PrivateRoute>
        } />
        <Route path="/events/:eventId" element={
          <PrivateRoute>
             <EventDetail />
          </PrivateRoute>
        } />
        <Route path="/scan" element={
          <PrivateRoute>
             <QRScanner />
          </PrivateRoute>
        } />
        <Route path="/admin" element={<AdminPanel />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
