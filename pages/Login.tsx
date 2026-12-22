import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useToast, getFriendlyErrorMessage } from '../context/ToastContext';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, Mail, ArrowRight, Shield, ArrowLeft } from 'lucide-react';
import { EDITORIAL_EASE, EditorialGridBackdrop } from '../components/ui/editorial-motion';
import { CipherRingSVG, NetworkMeshSVG, AnimatedKeyDrawSVG, CornerCrosshair } from '../components/ui/vault-motion-svgs';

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
        <div className="min-h-screen bg-[#141414] text-[#ede8dd] grid lg:grid-cols-2 relative overflow-x-hidden font-sans selection:bg-[#ede8dd]/20 selection:text-[#ede8dd]">
            {/* Left Bone Editorial Panel (desktop) */}
            <motion.aside
                initial={{ opacity: 0, x: -24 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.7, ease: EDITORIAL_EASE }}
                className="hidden lg:flex flex-col justify-between bg-[#ede8dd] text-[#141414] p-12 relative overflow-hidden border-r border-neutral-300"
            >
                {/* Subtle animated diagonal sweep */}
                <motion.div
                    aria-hidden="true"
                    animate={{ y: ['-100%', '200%'] }}
                    transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
                    className="pointer-events-none absolute inset-x-0 h-40 bg-gradient-to-b from-transparent via-[#141414]/[0.04] to-transparent"
                />

                {/* Rotating cryptographic dial watermark */}
                <CipherRingSVG
                    inverted
                    size={420}
                    className="absolute -right-28 top-1/2 -translate-y-1/2 opacity-20"
                />
                {/* Animated decentralized node mesh along bottom */}
                <div className="pointer-events-none absolute bottom-16 inset-x-0 opacity-20">
                    <NetworkMeshSVG inverted />
                </div>

                <div className="relative z-10 flex items-center justify-between">
                    <Link to="/" className="text-sm font-bold tracking-[0.26em] uppercase hover:opacity-70 transition-opacity">
                        SecureVault
                    </Link>
                    <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-neutral-500">
                        Zero-Knowledge
                    </span>
                </div>

                <div className="relative z-10 space-y-6 my-auto">
                    <motion.p
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.15, duration: 0.55, ease: EDITORIAL_EASE }}
                        className="text-[11px] font-semibold uppercase tracking-[0.26em] text-neutral-500"
                    >
                        Vault Access
                    </motion.p>
                    <motion.h1
                        initial={{ opacity: 0, y: 24 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.22, duration: 0.65, ease: EDITORIAL_EASE }}
                        className="font-display text-6xl xl:text-8xl uppercase leading-[0.88]"
                    >
                        Only<br />You Hold<br />
                        <span className="text-neutral-400">The Key.</span>
                    </motion.h1>
                    <motion.p
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.32, duration: 0.6, ease: EDITORIAL_EASE }}
                        className="text-neutral-600 max-w-md text-base leading-relaxed"
                    >
                        Every file is decrypted exclusively inside your browser. Our servers never see your documents or your password.
                    </motion.p>
                </div>

                <div className="relative z-10 grid grid-cols-3 gap-4 pt-6 border-t border-neutral-300 text-xs">
                    <div>
                        <div className="font-mono font-bold text-[#141414]">AES-256</div>
                        <div className="text-neutral-500 mt-0.5">GCM Cipher</div>
                    </div>
                    <div>
                        <div className="font-mono font-bold text-[#141414]">600,000×</div>
                        <div className="text-neutral-500 mt-0.5">PBKDF2 Rounds</div>
                    </div>
                    <div>
                        <div className="font-mono font-bold text-[#141414]">0 PII</div>
                        <div className="text-neutral-500 mt-0.5">Isolated Keys</div>
                    </div>
                </div>
            </motion.aside>

            {/* Right Ink Auth Panel */}
            <div className="relative flex flex-col min-h-screen">
                <EditorialGridBackdrop subtle />

                <header className="w-full px-5 sm:px-10 py-6 flex items-center justify-between relative z-10">
                    <Link to="/" className="lg:hidden text-xs sm:text-sm font-bold tracking-[0.24em] uppercase text-[#ede8dd]">
                        SecureVault
                    </Link>
                    <Link
                        to="/"
                        className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-neutral-400 hover:text-[#ede8dd] transition-colors px-3 py-1.5 rounded-full hover:bg-neutral-900 ml-auto"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Back to Home
                    </Link>
                </header>

                <main className="flex-1 flex items-center justify-center p-5 sm:p-8 relative z-10">
                    <motion.div
                        initial={{ opacity: 0, y: 24, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ duration: 0.6, ease: EDITORIAL_EASE }}
                        className="relative w-full max-w-md bg-[#141414]/95 backdrop-blur-xl rounded-3xl border border-neutral-800 p-6 sm:p-9 shadow-[0_30px_90px_-30px_rgba(0,0,0,0.9)]"
                    >
                        <CornerCrosshair className="absolute top-4 left-4" />
                        <CornerCrosshair className="absolute top-4 right-4" />
                        <div className="flex flex-col items-center mb-7">
                            <AnimatedKeyDrawSVG size={72} className="mb-3" />
                            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-neutral-400 mb-1.5">Access</p>
                            <h2 className="font-display text-2xl sm:text-3xl uppercase text-[#ede8dd] mb-1">Welcome Back</h2>
                            <p className="text-sm text-neutral-400">Unlock your zero-knowledge vault</p>
                        </div>

                        <AnimatePresence>
                            {error && (
                                <motion.div
                                    initial={{ opacity: 0, y: -8 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -8 }}
                                    className="bg-red-950/40 border border-red-500/40 text-red-200 p-3 rounded-xl mb-4 text-xs sm:text-sm"
                                >
                                    {error}
                                </motion.div>
                            )}
                        </AnimatePresence>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="space-y-1.5">
                                <label className="text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-400">Email</label>
                                <div className="relative">
                                    <Mail className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                                    <input
                                        type="email"
                                        required
                                        className="w-full bg-neutral-950 border border-neutral-800 rounded-xl py-3 pl-10 pr-4 text-[#ede8dd] placeholder:text-neutral-600 outline-none focus:border-[#ede8dd] focus:ring-1 focus:ring-[#ede8dd]/40 transition-all text-sm"
                                        placeholder="you@example.com"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-400">Password</label>
                                <div className="relative">
                                    <Lock className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                                    <input
                                        type="password"
                                        required
                                        className="w-full bg-neutral-950 border border-neutral-800 rounded-xl py-3 pl-10 pr-4 text-[#ede8dd] placeholder:text-neutral-600 outline-none focus:border-[#ede8dd] focus:ring-1 focus:ring-[#ede8dd]/40 transition-all text-sm"
                                        placeholder="••••••••"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                    />
                                </div>
                            </div>

                            <motion.button
                                whileHover={{ y: -2 }}
                                whileTap={{ scale: 0.98 }}
                                disabled={loading}
                                className="sv-btn-wipe w-full bg-[#ede8dd] hover:bg-[#e2dccf] text-[#141414] font-bold py-3.5 rounded-full transition-colors flex items-center justify-center gap-2 group disabled:opacity-50 disabled:cursor-not-allowed mt-6"
                            >
                                {loading ? 'Processing...' : 'Sign In'}
                                {!loading && <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />}
                            </motion.button>
                        </form>

                        <div className="my-6 flex items-center before:mt-0.5 before:flex-1 before:border-t before:border-neutral-800 after:mt-0.5 after:flex-1 after:border-t after:border-neutral-800">
                            <p className="mx-4 mb-0 text-center text-[11px] font-semibold uppercase tracking-[0.2em] text-neutral-500">
                                OR
                            </p>
                        </div>

                        <motion.button
                            whileHover={{ y: -1 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={handleGoogleSignIn}
                            disabled={loading}
                            className="w-full bg-transparent hover:bg-neutral-900 border border-neutral-700 hover:border-neutral-500 text-[#ede8dd] font-medium py-3 rounded-full transition-colors flex items-center justify-center gap-2.5 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                        >
                            <svg className="w-4 h-4" viewBox="0 0 24 24">
                                <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                            </svg>
                            Continue with Google
                        </motion.button>

                        <div className="mt-6 text-center text-sm text-neutral-400">
                            Don't have an account?{' '}
                            <Link to="/signup" className="text-[#ede8dd] hover:underline font-semibold transition-colors">
                                Create one
                            </Link>
                        </div>
                    </motion.div>
                </main>
            </div>
        </div>
    );
}
