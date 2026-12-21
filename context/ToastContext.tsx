import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

interface ToastItem {
  id: string;
  type: ToastType;
  title?: string;
  message: string;
  duration?: number;
}

interface ToastContextType {
  showToast: (message: string, type?: ToastType, title?: string, duration?: number) => void;
  success: (message: string, title?: string) => void;
  error: (message: string, title?: string) => void;
  warning: (message: string, title?: string) => void;
  info: (message: string, title?: string) => void;
}

const ToastContext = createContext<ToastContextType | null>(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}

/**
 * Maps common Firebase and Web API errors into user-friendly messages.
 */
export function getFriendlyErrorMessage(err: any, fallback = 'Something went wrong. Please try again.'): string {
  if (!err) return fallback;
  const code = err?.code || '';
  const msg = err?.message || '';

  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Invalid email or password. Please check your credentials and try again.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'An account with this email already exists. Please log in instead.';
  }
  if (code === 'auth/weak-password') {
    return 'Password is too weak. Please choose a stronger password.';
  }
  if (code === 'auth/invalid-email') {
    return 'Please enter a valid email address.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Too many failed attempts. Please wait a few minutes before trying again.';
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Sign-in popup was closed before completing. Please try again.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error. Please check your internet connection.';
  }
  if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
    return 'Permission denied. Please allow camera access in your browser settings.';
  }
  if (err?.name === 'NotFoundError' || err?.name === 'DevicesNotFoundError') {
    return 'No camera device was found on this device.';
  }
  if (err?.name === 'NotReadableError' || err?.name === 'TrackStartError') {
    return 'Camera is currently in use by another application.';
  }

  return msg || fallback;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastType = 'info', title?: string, duration = 4500) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-4), { id, type, title, message, duration }]);

      if (duration > 0) {
        setTimeout(() => {
          removeToast(id);
        }, duration);
      }
    },
    [removeToast]
  );

  const success = useCallback((message: string, title?: string) => showToast(message, 'success', title), [showToast]);
  const error = useCallback((message: string, title?: string) => showToast(message, 'error', title, 6000), [showToast]);
  const warning = useCallback((message: string, title?: string) => showToast(message, 'warning', title, 5500), [showToast]);
  const info = useCallback((message: string, title?: string) => showToast(message, 'info', title), [showToast]);

  const getStyles = (type: ToastType) => {
    switch (type) {
      case 'success':
        return {
          container: 'bg-[#f5f5f5] border-neutral-300 text-[#0a0a0a] shadow-[0_20px_50px_-15px_rgba(0,0,0,0.7)]',
          bar: 'bg-[#0a0a0a]',
          closeBtn: 'hover:bg-[#0a0a0a]/10 text-[#0a0a0a]/60 hover:text-[#0a0a0a]',
          icon: <CheckCircle2 className="w-5 h-5 text-[#0a0a0a] shrink-0 mt-0.5" />,
        };
      case 'error':
        return {
          container: 'bg-[#0a0a0a] border-red-500/60 text-[#f5f5f5] shadow-[0_20px_50px_-15px_rgba(0,0,0,0.85)]',
          bar: 'bg-red-500',
          closeBtn: 'hover:bg-white/10 text-white/60 hover:text-white',
          icon: <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />,
        };
      case 'warning':
        return {
          container: 'bg-[#0a0a0a] border-amber-400/60 text-[#f5f5f5] shadow-[0_20px_50px_-15px_rgba(0,0,0,0.85)]',
          bar: 'bg-amber-400',
          closeBtn: 'hover:bg-white/10 text-white/60 hover:text-white',
          icon: <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />,
        };
      default:
        return {
          container: 'bg-[#0a0a0a] border-[#f5f5f5]/40 text-[#f5f5f5] shadow-[0_20px_50px_-15px_rgba(0,0,0,0.85)]',
          bar: 'bg-[#f5f5f5]',
          closeBtn: 'hover:bg-white/10 text-white/60 hover:text-white',
          icon: <Info className="w-5 h-5 text-[#f5f5f5] shrink-0 mt-0.5" />,
        };
    }
  };

  return (
    <ToastContext.Provider value={{ showToast, success, error, warning, info }}>
      {children}

      {/* Toast Container - Responsive for mobile (top-center) and desktop (bottom-right) */}
      <div
        aria-live="polite"
        className="fixed z-[100] top-4 left-4 right-4 sm:top-auto sm:left-auto sm:bottom-5 sm:right-5 sm:w-full sm:max-w-sm flex flex-col gap-2.5 pointer-events-none"
      >
        {toasts.map((t) => {
          const style = getStyles(t.type);
          return (
            <div
              key={t.id}
              role="alert"
              className={`pointer-events-auto relative overflow-hidden flex items-start gap-3 p-4 rounded-2xl border backdrop-blur-xl transition-all duration-300 animate-toast-in ${style.container}`}
            >
              {style.icon}
              <div className="flex-1 min-w-0">
                {t.title && <p className="text-[10px] font-bold uppercase tracking-[0.2em] mb-0.5 opacity-75">{t.title}</p>}
                <p className="text-sm leading-snug break-words font-medium">{t.message}</p>
              </div>
              <button
                type="button"
                onClick={() => removeToast(t.id)}
                className={`p-1 rounded-full transition-colors shrink-0 ${style.closeBtn}`}
                aria-label="Dismiss notification"
              >
                <X className="w-4 h-4" />
              </button>
              {t.duration && t.duration > 0 && (
                <div
                  className={`absolute bottom-0 left-0 right-0 h-[2px] origin-left ${style.bar}`}
                  style={{ animation: `sv-toast-bar ${t.duration}ms linear forwards` }}
                />
              )}
            </div>
          );
        })}
      </div>

      <style>{`
        @keyframes toast-in {
          from { opacity: 0; transform: translateY(-8px) scale(0.97); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        .animate-toast-in {
          animation: toast-in 0.2s ease-out forwards;
        }
      `}</style>
    </ToastContext.Provider>
  );
}
