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
        <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 sm:p-6 relative overflow-x-hidden">
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#4f4f4f2e_1px,transparent_1px),linear-gradient(to_bottom,#4f4f4f2e_1px,transparent_1px)] bg-[size:14px_24px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] pointer-events-none" />

            <div className="w-full max-w-md mb-4 relative z-10">
                <Link
                    to="/"
                    className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors px-2 py-1 rounded-lg hover:bg-slate-900/60"
                >
                    <ArrowLeft className="w-4 h-4" />
                    Back to Home
                </Link>
            </div>

            <div className="w-full max-w-md bg-slate-900/60 backdrop-blur-xl rounded-2xl border border-slate-800 p-6 sm:p-8 shadow-2xl relative z-10">
                <div className="flex flex-col items-center mb-6 sm:mb-8">
                    <div className="w-14 h-14 sm:w-16 sm:h-16 bg-blue-500/10 rounded-2xl flex items-center justify-center mb-4 border border-blue-500/20">
                        <Shield className="w-7 h-7 sm:w-8 sm:h-8 text-blue-400" />
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-bold text-white mb-1.5">Welcome Back</h2>
                    <p className="text-sm sm:text-base text-slate-400">Access your secure vault</p>
                </div>

                {error && (
                    <div className="bg-red-500/10 border border-red-500/30 text-red-300 p-3 rounded-lg mb-4 text-xs sm:text-sm">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-1.5">
                        <label className="text-sm font-medium text-slate-300">Email</label>
                        <div className="relative">
                            <Mail className="w-5 h-5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                type="email"
                                required
                                className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2.5 pl-10 pr-4 text-slate-200 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all text-sm sm:text-base"
                                placeholder="you@example.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-sm font-medium text-slate-300">Password</label>
                        <div className="relative">
                            <Lock className="w-5 h-5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                type="password"
                                required
                                className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2.5 pl-10 pr-4 text-slate-200 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all text-sm sm:text-base"
                                placeholder="••••••••"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                            />
                        </div>
                    </div>

                    <button
                        disabled={loading}
                        className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-medium py-3 rounded-lg transition-all flex items-center justify-center gap-2 group disabled:opacity-50 disabled:cursor-not-allowed mt-6 shadow-lg shadow-blue-500/20"
                    >
                        {loading ? 'Processing...' : 'Sign In'}
                        {!loading && <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />}
                    </button>
                </form>

                <div className="my-6 flex items-center before:mt-0.5 before:flex-1 before:border-t before:border-slate-800 after:mt-0.5 after:flex-1 after:border-t after:border-slate-800">
                    <p className="mx-4 mb-0 text-center text-xs sm:text-sm font-medium text-slate-500">
                        OR
                    </p>
                </div>

                <button
                    onClick={handleGoogleSignIn}
                    disabled={loading}
                    className="w-full bg-slate-800/50 hover:bg-slate-700/50 border border-slate-700 text-white font-medium py-2.5 rounded-lg transition-all flex items-center justify-center gap-2 group disabled:opacity-50 disabled:cursor-not-allowed shadow-lg text-sm sm:text-base"
                >
                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                        <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                    </svg>
                    Continue with Google
                </button>

                <div className="mt-6 text-center text-sm text-slate-400">
                    Don't have an account?{' '}
                    <Link to="/signup" className="text-blue-400 hover:text-blue-300 font-medium transition-colors">
                        Create one
                    </Link>
                </div>

                <p className="mt-4 text-center text-[11px] text-slate-500 leading-relaxed">
                    Zero-Knowledge Vault: We never have access to your uploaded files or your Master Password.
                </p>
            </div>
        </div>
    );
}
