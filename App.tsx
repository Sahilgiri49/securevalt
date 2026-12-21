import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { Vault } from './components/Vault';
import { EditorialGridBackdrop } from './components/ui/editorial-motion';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Landing from './pages/Landing';

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { currentUser } = useAuth();

  if (!currentUser) {
    return <Navigate to="/login" />;
  }

  return <>{children}</>;
}

// Redirect authenticad users away from public pages
function PublicRoute({ children }: { children: React.ReactNode }) {
  const { currentUser } = useAuth();

  if (currentUser) {
    return <Navigate to="/vault" />;
  }

  return <>{children}</>;
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <Router>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
            <Route path="/signup" element={<PublicRoute><Signup /></PublicRoute>} />
            <Route
              path="/vault"
              element={
                <PrivateRoute>
                  <div className="min-h-screen bg-[#020617] text-[#f1f5f9] pb-20 overflow-x-hidden relative selection:bg-[#f1f5f9]/20 selection:text-[#f1f5f9]">
                    <EditorialGridBackdrop subtle />
                    <div className="w-full h-px bg-slate-800 relative z-10" />
                    <div className="relative z-10">
                      <Vault />
                    </div>
                  </div>
                </PrivateRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Router>
      </AuthProvider>
    </ToastProvider>
  );
}