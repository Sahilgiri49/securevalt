import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useToast, getFriendlyErrorMessage } from '../context/ToastContext';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, Mail, ArrowRight, ShieldCheck, Check, X, ArrowLeft, ShieldAlert, FileText } from 'lucide-react';
import { EDITORIAL_EASE, EditorialGridBackdrop } from '../components/ui/editorial-motion';
import { CipherRingSVG, NetworkMeshSVG, AnimatedKeyDrawSVG, CornerCrosshair } from '../components/ui/vault-motion-svgs';

export default function Signup() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [acceptedTerms, setAcceptedTerms] = useState(false);
    const [showTermsModal, setShowTermsModal] = useState(false);
    const [error, setError] = useState('');
    const [successMsg, setSuccessMsg] = useState('');
    const [loading, setLoading] = useState(false);
    const { signup, sendEmailVerification, logout, loginWithGoogle } = useAuth();
    const toast = useToast();
    const navigate = useNavigate();

    const handleGoogleSignIn = async () => {
        if (!acceptedTerms) {
            const msg = 'Please acknowledge the Zero-Knowledge & User Responsibility notice before continuing.';
            setError(msg);
            toast.warning(msg, 'Consent Required');
            return;
        }
        try {
            setError('');
            setLoading(true);
            await loginWithGoogle();
            toast.success('Account connected with Google.', 'Welcome');
            navigate('/vault');
        } catch (err: any) {
            const friendly = getFriendlyErrorMessage(err, 'Google sign-in failed.');
            setError(friendly);
            toast.error(friendly, 'Google Sign-In Failed');
        }
        setLoading(false);
    };

    const passwordRequirements = [
        { id: 'length', label: 'At least 8 characters', regex: /.{8,}/ },
        { id: 'uppercase', label: 'One uppercase letter', regex: /[A-Z]/ },
        { id: 'lowercase', label: 'One lowercase letter', regex: /[a-z]/ },
        { id: 'number', label: 'One number', regex: /[0-9]/ },
        { id: 'special', label: 'One special character', regex: /[^A-Za-z0-9]/ },
    ];

    const getPasswordStrength = (pass: string) => {
        let metCount = 0;
        passwordRequirements.forEach(req => {
            if (req.regex.test(pass)) metCount++;
        });
        return metCount;
    };

    const strength = getPasswordStrength(password);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();

        if (!acceptedTerms) {
            const msg = 'Please accept the Zero-Knowledge & User Responsibility terms before creating an account.';
            setError(msg);
            toast.warning(msg, 'Consent Required');
            return;
        }

        if (password !== confirmPassword) {
            const msg = 'Passwords do not match.';
            setError(msg);
            toast.error(msg, 'Validation Error');
            return;
        }

        if (strength < 5) {
            const msg = 'Please meet all password requirements.';
            setError(msg);
            toast.warning(msg, 'Weak Password');
            return;
        }

        try {
            setError('');
            setSuccessMsg('');
            setLoading(true);
            const userCredential = await signup(email, password);
            
            // Send verification email
            await sendEmailVerification(userCredential.user);
            await logout(); // Sign them out immediately so they have to verify

            const okMsg = "Account created! Please check your email to verify your account before logging in.";
            setSuccessMsg(okMsg);
            toast.success(okMsg, 'Verification Sent');
            setEmail('');
            setPassword('');
            setConfirmPassword('');
        } catch (err: any) {
            const friendly = getFriendlyErrorMessage(err, 'Failed to create account.');
            setError(friendly);
            toast.error(friendly, 'Signup Failed');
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
                        New Vault
                    </span>
                </div>

                <div className="relative z-10 space-y-6 my-auto">
                    <motion.p
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.15, duration: 0.55, ease: EDITORIAL_EASE }}
                        className="text-[11px] font-semibold uppercase tracking-[0.26em] text-neutral-500"
                    >
                        Privacy By Design
                    </motion.p>
                    <motion.h1
                        initial={{ opacity: 0, y: 24 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.22, duration: 0.65, ease: EDITORIAL_EASE }}
                        className="font-display text-6xl xl:text-8xl uppercase leading-[0.88]"
                    >
                        Zero<br />Trust.<br />
                        <span className="text-neutral-400">Zero Leaks.</span>
                    </motion.h1>
                    <motion.p
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.32, duration: 0.6, ease: EDITORIAL_EASE }}
                        className="text-neutral-600 max-w-md text-base leading-relaxed"
                    >
                        Initialize your isolated cryptographic vault. Files are encrypted client-side before upload and anchored for verifiable integrity.
                    </motion.p>
                </div>

                <div className="relative z-10 grid grid-cols-3 gap-4 pt-6 border-t border-neutral-300 text-xs">
                    <div>
                        <div className="font-mono font-bold text-[#141414]">25 MB</div>
                        <div className="text-neutral-500 mt-0.5">Per File</div>
                    </div>
                    <div>
                        <div className="font-mono font-bold text-[#141414]">IPFS</div>
                        <div className="text-neutral-500 mt-0.5">Decentralized</div>
                    </div>
                    <div>
                        <div className="font-mono font-bold text-[#141414]">SHA-256</div>
                        <div className="text-neutral-500 mt-0.5">Hash Verified</div>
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

                <main className="flex-1 flex items-center justify-center p-5 sm:p-8 pb-12 relative z-10">
                    <motion.div
                        initial={{ opacity: 0, y: 24, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ duration: 0.6, ease: EDITORIAL_EASE }}
                        className="relative w-full max-w-md bg-[#141414]/95 backdrop-blur-xl rounded-3xl border border-neutral-800 p-6 sm:p-9 shadow-[0_30px_90px_-30px_rgba(0,0,0,0.9)]"
                    >
                        <CornerCrosshair className="absolute top-4 left-4" />
                        <CornerCrosshair className="absolute top-4 right-4" />
                        <div className="flex flex-col items-center mb-6">
                            <AnimatedKeyDrawSVG size={68} className="mb-3" />
                            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-neutral-400 mb-1.5">Initialize</p>
                            <h2 className="font-display text-2xl sm:text-3xl uppercase text-[#ede8dd] mb-1">Create Account</h2>
                            <p className="text-sm text-neutral-400">Set up your zero-knowledge vault</p>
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
                            {successMsg && (
                                <motion.div
                                    initial={{ opacity: 0, y: -8 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -8 }}
                                    className="bg-emerald-950/40 border border-emerald-500/40 text-emerald-200 p-3 rounded-xl mb-4 text-xs sm:text-sm"
                                >
                                    {successMsg}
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
                                <label className="text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-400">Account Password</label>
                                <div className="relative">
                                    <Lock className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                                    <input
                                        type="password"
                                        required
                                        className="w-full bg-neutral-950 border border-neutral-800 rounded-xl py-3 pl-10 pr-10 text-[#ede8dd] placeholder:text-neutral-600 outline-none focus:border-[#ede8dd] focus:ring-1 focus:ring-[#ede8dd]/40 transition-all text-sm"
                                        placeholder="Strong password"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                    />
                                    <div className="absolute right-3.5 top-1/2 -translate-y-1/2">
                                        {strength >= 5 ? (
                                            <Check className="w-4 h-4 text-[#ede8dd]" />
                                        ) : (
                                            <div className="text-xs text-neutral-500 font-mono">{strength}/5</div>
                                        )}
                                    </div>
                                </div>

                                {/* Animated strength bar */}
                                <div className="w-full h-1 bg-neutral-900 rounded-full overflow-hidden">
                                    <motion.div
                                        initial={false}
                                        animate={{ width: `${(strength / 5) * 100}%` }}
                                        transition={{ duration: 0.25, ease: EDITORIAL_EASE }}
                                        className="h-full bg-[#ede8dd]"
                                    />
                                </div>

                                {/* Password Strength Indicators */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 pt-1 ml-1">
                                    {passwordRequirements.map((req) => (
                                        <div key={req.id} className="flex items-center gap-2 text-xs">
                                            {req.regex.test(password) ? (
                                                <Check className="w-3 h-3 text-[#ede8dd] shrink-0" />
                                            ) : (
                                                <X className="w-3 h-3 text-neutral-600 shrink-0" />
                                            )}
                                            <span className={req.regex.test(password) ? "text-neutral-300" : "text-neutral-500 transition-colors"}>
                                                {req.label}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-400">Confirm Password</label>
                                <div className="relative">
                                    <Lock className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                                    <input
                                        type="password"
                                        required
                                        className="w-full bg-neutral-950 border border-neutral-800 rounded-xl py-3 pl-10 pr-4 text-[#ede8dd] placeholder:text-neutral-600 outline-none focus:border-[#ede8dd] focus:ring-1 focus:ring-[#ede8dd]/40 transition-all text-sm"
                                        placeholder="Confirm password"
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                    />
                                </div>
                            </div>

                            {/* Zero-Knowledge Notice & User Consent */}
                            <div className="p-3.5 rounded-xl bg-neutral-900/60 border border-neutral-800 space-y-2.5">
                                <div className="flex items-start gap-2.5">
                                    <ShieldAlert className="w-4 h-4 text-[#ede8dd] shrink-0 mt-0.5" />
                                    <p className="text-xs text-neutral-300 leading-relaxed">
                                        <strong className="text-[#ede8dd]">Zero-Knowledge &amp; Sole Responsibility:</strong> Your files are encrypted on your device. <strong className="text-[#ede8dd]">We cannot view, access, or recover your uploaded data.</strong> Only you are responsible for your files and Master Password.
                                    </p>
                                </div>

                                <label className="flex items-start gap-2.5 cursor-pointer pt-2 border-t border-neutral-800">
                                    <input
                                        type="checkbox"
                                        checked={acceptedTerms}
                                        onChange={(e) => setAcceptedTerms(e.target.checked)}
                                        className="mt-0.5 w-4 h-4 rounded border-neutral-600 bg-neutral-950 accent-[#ede8dd] shrink-0"
                                    />
                                    <span className="text-xs text-neutral-300 leading-snug">
                                        I understand and agree to the{' '}
                                        <button
                                            type="button"
                                            onClick={() => setShowTermsModal(true)}
                                            className="text-[#ede8dd] underline underline-offset-2 font-medium hover:opacity-80"
                                        >
                                            Zero-Knowledge Terms &amp; Privacy Notice
                                        </button>
                                        , and accept sole responsibility for my data and encryption keys.
                                    </span>
                                </label>
                            </div>

                            <motion.button
                                whileHover={{ y: -2 }}
                                whileTap={{ scale: 0.98 }}
                                disabled={loading}
                                className="sv-btn-wipe w-full bg-[#ede8dd] hover:bg-[#e2dccf] text-[#141414] font-bold py-3.5 rounded-full transition-colors flex items-center justify-center gap-2 group disabled:opacity-50 disabled:cursor-not-allowed mt-4"
                            >
                                {loading ? 'Processing...' : 'Create Account'}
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
                            Already have an account?{' '}
                            <Link to="/login" className="text-[#ede8dd] hover:underline font-semibold transition-colors">
                                Sign In
                            </Link>
                        </div>
                    </motion.div>
                </main>
            </div>

            {/* Terms & Zero-Knowledge Modal */}
            <AnimatePresence>
                {showTermsModal && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setShowTermsModal(false)}
                        className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
                    >
                        <motion.div
                            initial={{ opacity: 0, scale: 0.96, y: 12 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.96, y: 12 }}
                            transition={{ duration: 0.25, ease: EDITORIAL_EASE }}
                            onClick={(e) => e.stopPropagation()}
                            className="bg-[#141414] border border-neutral-700 rounded-2xl max-w-lg w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden"
                        >
                            <div className="p-4 sm:p-5 border-b border-neutral-800 flex items-center justify-between">
                                <div className="flex items-center gap-2.5">
                                    <FileText className="w-5 h-5 text-[#ede8dd]" />
                                    <h3 className="text-base sm:text-lg font-bold text-[#ede8dd]">Zero-Knowledge Terms &amp; Privacy Notice</h3>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setShowTermsModal(false)}
                                    className="p-1.5 rounded-full text-neutral-400 hover:text-[#ede8dd] hover:bg-neutral-800 transition-colors"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                            <div className="p-4 sm:p-6 overflow-y-auto space-y-4 text-xs sm:text-sm text-neutral-300 leading-relaxed">
                                <div className="p-3.5 rounded-xl bg-[#ede8dd] text-[#141414]">
                                    <strong>1. Complete Zero-Knowledge Privacy:</strong> Every file you upload is encrypted locally in your browser using AES-256-GCM before it ever touches our network, IPFS, or the blockchain.
                                </div>
                                <div>
                                    <h4 className="font-semibold text-[#ede8dd] mb-1">2. We Cannot Access Your Data</h4>
                                    <p className="text-neutral-400">
                                        SecureVault administrators, developers, and servers never receive your Master Password or unencrypted files. Even if legally compelled or technically inspected, your stored blobs are mathematically unreadable without your key.
                                    </p>
                                </div>
                                <div>
                                    <h4 className="font-semibold text-[#ede8dd] mb-1">3. User Responsibility &amp; No Recovery</h4>
                                    <p className="text-neutral-400">
                                        You are solely responsible for the data you upload and for remembering your Master Password. <strong className="text-[#ede8dd]">If you forget your Master Password, there is no password reset, no support override, and no way to retrieve or decrypt your files.</strong>
                                    </p>
                                </div>
                                <div>
                                    <h4 className="font-semibold text-[#ede8dd] mb-1">4. Lawful Use</h4>
                                    <p className="text-neutral-400">
                                        You agree to use SecureVault only for lawful purposes and take full responsibility for all encrypted content stored under your isolated vault key.
                                    </p>
                                </div>
                            </div>
                            <div className="p-4 border-t border-neutral-800 flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setShowTermsModal(false)}
                                    className="px-4 py-2 rounded-full text-sm text-neutral-300 hover:bg-neutral-800 transition-colors"
                                >
                                    Close
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setAcceptedTerms(true);
                                        setShowTermsModal(false);
                                    }}
                                    className="px-5 py-2 rounded-full text-sm font-semibold bg-[#ede8dd] text-[#141414] hover:bg-white transition-colors"
                                >
                                    I Understand &amp; Agree
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
