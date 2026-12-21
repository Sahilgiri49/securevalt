import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast, getFriendlyErrorMessage } from '../context/ToastContext';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, Mail, ArrowRight, ShieldCheck, Check, X, ArrowLeft, ShieldAlert, FileText } from 'lucide-react';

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

            <div className="w-full max-w-md bg-slate-900/60 backdrop-blur-xl rounded-2xl border border-slate-800 p-6 sm:p-8 shadow-2xl relative z-10 mb-8">
                <div className="flex flex-col items-center mb-6 sm:mb-8">
                    <div className="w-14 h-14 sm:w-16 sm:h-16 bg-blue-500/10 rounded-2xl flex items-center justify-center mb-4 border border-blue-500/20">
                        <ShieldCheck className="w-7 h-7 sm:w-8 sm:h-8 text-blue-400" />
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-bold text-white mb-1.5">Create Account</h2>
                    <p className="text-sm sm:text-base text-slate-400">Set up your secure vault</p>
                </div>

                {error && <div className="bg-red-500/10 border border-red-500/30 text-red-300 p-3 rounded-lg mb-4 text-xs sm:text-sm">{error}</div>}
                {successMsg && <div className="bg-green-500/10 border border-green-500/30 text-green-300 p-3 rounded-lg mb-4 text-xs sm:text-sm">{successMsg}</div>}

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
                        <label className="text-sm font-medium text-slate-300">Account Password</label>
                        <div className="relative">
                            <Lock className="w-5 h-5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                type="password"
                                required
                                className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2.5 pl-10 pr-10 text-slate-200 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all text-sm sm:text-base"
                                placeholder="Strong password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                            />
                            <div className="absolute right-3 top-1/2 -translate-y-1/2">
                                {strength >= 5 ? (
                                    <Check className="w-4 h-4 text-green-500" />
                                ) : (
                                    <div className="text-xs text-slate-500 font-mono">{strength}/5</div>
                                )}
                            </div>
                        </div>

                        {/* Password Strength Indicators */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 pt-1 ml-1">
                            {passwordRequirements.map((req) => (
                                <div key={req.id} className="flex items-center gap-2 text-xs">
                                    {req.regex.test(password) ? (
                                        <Check className="w-3 h-3 text-green-500 shrink-0" />
                                    ) : (
                                        <X className="w-3 h-3 text-slate-600 shrink-0" />
                                    )}
                                    <span className={req.regex.test(password) ? "text-slate-300" : "text-slate-500 transition-colors"}>
                                        {req.label}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-sm font-medium text-slate-300">Confirm Password</label>
                        <div className="relative">
                            <Lock className="w-5 h-5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                type="password"
                                required
                                className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2.5 pl-10 pr-4 text-slate-200 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all text-sm sm:text-base"
                                placeholder="Confirm password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                            />
                        </div>
                    </div>

                    {/* Zero-Knowledge Notice & User Consent */}
                    <div className="p-3.5 rounded-xl bg-amber-950/25 border border-amber-500/30 space-y-2.5">
                        <div className="flex items-start gap-2.5">
                            <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                            <p className="text-xs text-amber-200/90 leading-relaxed">
                                <strong>Zero-Knowledge & Sole Responsibility:</strong> Your files are encrypted on your device. <strong>We cannot view, access, or recover your uploaded data.</strong> Only you are responsible for your files and Master Password.
                            </p>
                        </div>

                        <label className="flex items-start gap-2.5 cursor-pointer pt-1 border-t border-amber-500/15">
                            <input
                                type="checkbox"
                                checked={acceptedTerms}
                                onChange={(e) => setAcceptedTerms(e.target.checked)}
                                className="mt-0.5 w-4 h-4 rounded border-slate-600 bg-slate-950 text-blue-500 focus:ring-blue-500 shrink-0"
                            />
                            <span className="text-xs text-slate-300 leading-snug">
                                I understand and agree to the{' '}
                                <button
                                    type="button"
                                    onClick={() => setShowTermsModal(true)}
                                    className="text-blue-400 hover:text-blue-300 underline underline-offset-2 font-medium"
                                >
                                    Zero-Knowledge Terms & Privacy Notice
                                </button>
                                , and accept sole responsibility for my data and encryption keys.
                            </span>
                        </label>
                    </div>

                    <button
                        disabled={loading}
                        className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-medium py-3 rounded-lg transition-all flex items-center justify-center gap-2 group disabled:opacity-50 disabled:cursor-not-allowed mt-4 shadow-lg shadow-blue-500/20"
                    >
                        {loading ? 'Processing...' : 'Create Account'}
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
                    Already have an account?{' '}
                    <Link to="/login" className="text-blue-400 hover:text-blue-300 font-medium transition-colors">
                        Sign In
                    </Link>
                </div>
            </div>

            {/* Terms & Zero-Knowledge Modal */}
            {showTermsModal && (
                <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
                        <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                                <FileText className="w-5 h-5 text-blue-400" />
                                <h3 className="text-base sm:text-lg font-bold text-white">Zero-Knowledge Terms & Privacy Notice</h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowTermsModal(false)}
                                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 text-xs sm:text-sm text-slate-300 leading-relaxed">
                            <div className="p-3 rounded-xl bg-blue-950/30 border border-blue-500/30 text-blue-200">
                                <strong>1. Complete Zero-Knowledge Privacy:</strong> Every file you upload is encrypted locally in your browser using AES-256-GCM before it ever touches our network, IPFS, or the blockchain.
                            </div>
                            <div>
                                <h4 className="font-semibold text-white mb-1">2. We Cannot Access Your Data</h4>
                                <p className="text-slate-400">
                                    SecureVault administrators, developers, and servers never receive your Master Password or unencrypted files. Even if legally compelled or technically inspected, your stored blobs are mathematically unreadable without your key.
                                </p>
                            </div>
                            <div>
                                <h4 className="font-semibold text-white mb-1">3. User Responsibility & No Recovery</h4>
                                <p className="text-slate-400">
                                    You are solely responsible for the data you upload and for remembering your Master Password. <strong>If you forget your Master Password, there is no password reset, no support override, and no way to retrieve or decrypt your files.</strong>
                                </p>
                            </div>
                            <div>
                                <h4 className="font-semibold text-white mb-1">4. Lawful Use</h4>
                                <p className="text-slate-400">
                                    You agree to use SecureVault only for lawful purposes and take full responsibility for all encrypted content stored under your isolated vault key.
                                </p>
                            </div>
                        </div>
                        <div className="p-4 border-t border-slate-800 bg-slate-900/90 flex justify-end gap-3">
                            <button
                                type="button"
                                onClick={() => setShowTermsModal(false)}
                                className="px-4 py-2 rounded-lg text-sm text-slate-300 hover:bg-slate-800 transition-colors"
                            >
                                Close
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setAcceptedTerms(true);
                                    setShowTermsModal(false);
                                }}
                                className="px-4 py-2 rounded-lg text-sm font-semibold bg-blue-600 hover:bg-blue-500 text-white transition-colors"
                            >
                                I Understand & Agree
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
