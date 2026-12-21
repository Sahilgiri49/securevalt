import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { Vault } from './components/Vault';
import { EDITORIAL_EASE, EditorialGridBackdrop } from './components/ui/editorial-motion';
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

// Redirect authenticated users away from public pages
function PublicRoute({ children }: { children: React.ReactNode }) {
  const { currentUser } = useAuth();

  if (currentUser) {
    return <Navigate to="/vault" />;
  }

  return <>{children}</>;
}

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -12 }}
        transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
      >
        <Routes location={location}>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
          <Route path="/signup" element={<PublicRoute><Signup /></PublicRoute>} />
          <Route
            path="/vault"
            element={
              <PrivateRoute>
                <div className="min-h-screen bg-[#0a0a0a] text-[#f5f5f5] pb-20 overflow-x-hidden relative selection:bg-[#f5f5f5]/20 selection:text-[#f5f5f5]">
                  <EditorialGridBackdrop subtle />
                  <div className="w-full h-px bg-neutral-800 relative z-10" />
                  <div className="relative z-10">
                    <Vault />
                  </div>
                </div>
              </PrivateRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </motion.div>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <Router>
          <AnimatedRoutes />
        </Router>
      </AuthProvider>
    </ToastProvider>
  );
}
