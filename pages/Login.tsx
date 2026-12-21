import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast, getFriendlyErrorMessage } from '../context/ToastContext';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, Mail, ArrowRight, Shield, ArrowLeft } from 'lucide-react';

export default function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { login, logout, loginWithGoogle } = useAuth();
    const toast = useToast();
    const navigate = useNavigate();

    const handleGoogleSignIn = async () => {
        try {
            setError('');
            setLoading(true);
            await loginWithGoogle();
            toast.success('Signed in with Google successfully.', 'Welcome Back');
            navigate('/vault');
        } catch (err: any) {
            const friendly = getFriendlyErrorMessage(err, 'Google sign-in failed.');
            setError(friendly);
            toast.error(friendly, 'Sign-In Failed');
        }
        setLoading(false);
    };

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();

        try {
            setError('');
            setLoading(true);
            const userCredential = await login(email, password);
            
            // Critical check: force network fetch of latest user metadata
            await userCredential.user.reload();
            
            if (!userCredential.user.emailVerified) {
                await logout();
                throw new Error("Please verify your email address to log in. Check your inbox.");
            }

            toast.success('Welcome back to your SecureVault.', 'Authenticated');
            navigate('/vault');
        } catch (err: any) {
            await logout().catch(() => {}); // Fallback cleanup purely for UX safety
            const friendly = getFriendlyErrorMessage(err, 'Failed to log in.');
            setError(friendly);
            toast.error(friendly, 'Login Error');
        }

        setLoading(false);
    }

    return (
        <div className="min-h-screen bg-[#020617] text-[#f1f5f9] flex flex-col relative overflow-x-hidden font-sans selection:bg-[#f1f5f9]/20 selection:text-[#f1f5f9]">
            <header className="w-full max-w-7xl mx-auto px-4 sm:px-8 py-6 flex items-center justify-between relative z-10">
                <Link to="/" className="text-sm sm:text-base font-semibold tracking-[0.24em] uppercase text-[#f1f5f9] hover:opacity-80 transition-opacity">
                    SecureVault
                </Link>
                <Link
                    to="/"
                    className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-400 hover:text-[#f1f5f9] transition-colors px-3 py-1.5 rounded-full hover:bg-slate-900"
                >
                    <ArrowLeft className="w-4 h-4" />
                    Back to Home
                </Link>
            </header>

            <main className="flex-1 flex items-center justify-center p-4 sm:p-6 relative z-10">
                <div className="w-full max-w-md bg-[#020617] rounded-3xl border border-slate-800 p-6 sm:p-9 shadow-2xl">
                    <div className="flex flex-col items-center mb-7">
                        <div className="w-14 h-14 bg-[#f1f5f9] text-[#020617] rounded-full flex items-center justify-center mb-4">
                            <Shield className="w-6 h-6" />
                        </div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-slate-400 mb-1.5">Access</p>
                        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#f1f5f9] mb-1">Welcome Back</h2>
                        <p className="text-sm text-slate-400">Unlock your zero-knowledge vault</p>
                    </div>

                    {error && (
                        <div className="bg-red-950/40 border border-red-500/40 text-red-200 p-3 rounded-xl mb-4 text-xs sm:text-sm">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">Email</label>
                            <div className="relative">
                                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                                <input
                                    type="email"
                                    required
                                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-3 pl-10 pr-4 text-[#f1f5f9] placeholder:text-slate-600 outline-none focus:border-[#f1f5f9] focus:ring-1 focus:ring-[#f1f5f9]/40 transition-all text-sm"
                                    placeholder="you@example.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">Password</label>
                            <div className="relative">
                                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                                <input
                                    type="password"
                                    required
                                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-3 pl-10 pr-4 text-[#f1f5f9] placeholder:text-slate-600 outline-none focus:border-[#f1f5f9] focus:ring-1 focus:ring-[#f1f5f9]/40 transition-all text-sm"
                                    placeholder="••••••••"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                />
                            </div>
                        </div>

                        <button
                            disabled={loading}
                            className="w-full bg-[#f1f5f9] hover:bg-white text-[#020617] font-semibold py-3 rounded-full transition-all flex items-center justify-center gap-2 group disabled:opacity-50 disabled:cursor-not-allowed mt-6 hover:-translate-y-0.5"
                        >
                            {loading ? 'Processing...' : 'Sign In'}
                            {!loading && <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />}
                        </button>
                    </form>

                    <div className="my-6 flex items-center before:mt-0.5 before:flex-1 before:border-t before:border-slate-800 after:mt-0.5 after:flex-1 after:border-t after:border-slate-800">
                        <p className="mx-4 mb-0 text-center text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500">
                            OR
                        </p>
                    </div>

                    <button
                        onClick={handleGoogleSignIn}
                        disabled={loading}
                        className="w-full bg-transparent hover:bg-slate-900 border border-slate-700 hover:border-slate-500 text-[#f1f5f9] font-medium py-3 rounded-full transition-all flex items-center justify-center gap-2.5 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                    >
                        <svg className="w-4 h-4" viewBox="0 0 24 24">
                            <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                        </svg>
                        Continue with Google
                    </button>

                    <div className="mt-6 text-center text-sm text-slate-400">
                        Don't have an account?{' '}
                        <Link to="/signup" className="text-[#f1f5f9] hover:underline font-semibold transition-colors">
                            Create one
                        </Link>
                    </div>

                    <p className="mt-5 text-center text-[11px] text-slate-500 leading-relaxed">
                        Zero-Knowledge Vault: We never have access to your uploaded files or your Master Password.
                    </p>
                </div>
            </main>
        </div>
    );
}
