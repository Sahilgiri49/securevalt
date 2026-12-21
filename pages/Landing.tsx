import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
    Shield, Lock, Eye, Database, Smartphone, Globe, CheckCircle, SparklesIcon,
    LogOut, Menu, X, KeyRound, UploadCloud, Unlock, ShieldAlert, ChevronDown, FileText
} from 'lucide-react';
import NeuralBackground from '../components/ui/flow-field-background';
import DatabaseWithRestApi from '../components/ui/database-with-rest-api';
import { ButtonCta } from '../components/ui/button-shiny';
import { useAuth } from '../context/AuthContext';
import { useToast, getFriendlyErrorMessage } from '../context/ToastContext';

const FAQ_ITEMS = [
    {
        q: "What happens if I forget my Master Password?",
        a: "There is no way to recover or reset your Master Password. Because SecureVault uses true zero-knowledge encryption, your password never leaves your device and is never stored on our servers. If you forget it, your encrypted files cannot be retrieved by anyone — not even us."
    },
    {
        q: "Can SecureVault admins or anyone else view my uploaded files?",
        a: "No. Your files are encrypted inside your browser using AES-256-GCM before being uploaded to IPFS and Polygon. Our servers and storage nodes only ever see unreadable encrypted ciphertext. Only you can access and decrypt your data."
    },
    {
        q: "What file types and sizes are supported?",
        a: "You can encrypt and store any file format — including PDFs, Word documents, Excel spreadsheets, PowerPoints, ZIP archives, text files, and photos (including direct capture from your phone's rear or front camera) up to 25MB per file."
    },
    {
        q: "How does mobile camera capture work?",
        a: "Inside the Vault, tap the Camera button to take a photo directly. On mobile devices, it opens your rear camera by default for scanning documents, and you can switch between Rear and Front cameras anytime with a single tap. The photo is encrypted immediately on your device."
    }
];

export default function Landing() {
    const { currentUser, logout } = useAuth();
    const toast = useToast();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [openFaq, setOpenFaq] = useState<number | null>(0);
    const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | null>(null);

    const handleLogout = async () => {
        try {
            await logout();
            toast.success('You have been logged out securely.', 'Signed Out');
        } catch (error) {
            console.error("Failed to log out", error);
            toast.error(getFriendlyErrorMessage(error, 'Failed to log out.'));
        }
    };

    const navLinks = [
        { href: '#how-it-works', label: 'How It Works' },
        { href: '#security', label: 'Security' },
        { href: '#features', label: 'Features' },
        { href: '#about', label: 'Zero-Knowledge' },
        { href: '#faq', label: 'FAQ' },
    ];

    return (
        <div className="min-h-screen bg-slate-950 text-slate-50 overflow-x-hidden font-sans selection:bg-purple-500/30">

            {/* Dynamic Background */}
            <div className="fixed inset-0 z-0 pointer-events-none">
                <NeuralBackground
                    color="#a855f7"
                    speed={0.8}
                    particleCount={600}
                    trailOpacity={0.15}
                />
            </div>

            {/* Navbar */}
            <nav className="relative z-50 px-4 sm:px-6 py-4 sm:py-6 max-w-7xl mx-auto">
                <div className="flex items-center justify-between">
                    <Link to="/" className="flex items-center gap-2.5 sm:gap-3 shrink-0">
                        <div className="p-2 bg-gradient-to-tr from-purple-600 to-indigo-600 rounded-lg shadow-lg shadow-purple-500/20">
                            <Shield className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                        </div>
                        <span className="text-lg sm:text-xl font-bold bg-clip-text text-transparent bg-gradient-to-tr from-white to-slate-400">
                            SecureVault
                        </span>
                    </Link>

                    <div className="hidden lg:flex items-center gap-7 text-sm font-medium text-slate-400">
                        {navLinks.map((link) => (
                            <a key={link.href} href={link.href} className="hover:text-white transition-colors">
                                {link.label}
                            </a>
                        ))}
                    </div>

                    <div className="flex items-center gap-2 sm:gap-4">
                        {currentUser ? (
                            <>
                                <Link
                                    to="/vault"
                                    className="px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-full bg-indigo-600/20 hover:bg-indigo-600/40 border border-indigo-500/30 text-indigo-300 backdrop-blur-md text-xs sm:text-sm font-medium transition-all hover:scale-105 active:scale-95 shadow-lg shadow-indigo-900/20"
                                >
                                    Go to Vault
                                </Link>
                                <button
                                    onClick={handleLogout}
                                    className="hidden sm:flex group items-center gap-2 px-4 py-2.5 rounded-full bg-red-950/40 hover:bg-red-900/60 border border-red-900/50 hover:border-red-500/50 text-red-300 backdrop-blur-md text-sm font-medium transition-all hover:scale-105 active:scale-95 shadow-lg shadow-red-900/10"
                                >
                                    <LogOut className="w-4 h-4 text-red-500 group-hover:text-red-400" /> Log Out
                                </button>
                            </>
                        ) : (
                            <>
                                <Link to="/login" className="text-xs sm:text-sm font-medium text-slate-300 hover:text-white transition-colors px-2 py-1">
                                    Log In
                                </Link>
                                <Link to="/signup" className="px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/10 backdrop-blur-md text-xs sm:text-sm font-medium transition-all hover:scale-105 active:scale-95 shadow-lg">
                                    Get Started
                                </Link>
                            </>
                        )}

                        <button
                            type="button"
                            onClick={() => setMobileMenuOpen((prev) => !prev)}
                            className="lg:hidden p-2 rounded-lg bg-slate-900/70 border border-slate-800 text-slate-300 hover:text-white"
                            aria-label="Toggle navigation menu"
                        >
                            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                        </button>
                    </div>
                </div>

                {/* Mobile Dropdown Menu */}
                {mobileMenuOpen && (
                    <div className="lg:hidden mt-3 p-4 rounded-2xl bg-slate-900/95 border border-slate-800 backdrop-blur-xl shadow-2xl space-y-2">
                        {navLinks.map((link) => (
                            <a
                                key={link.href}
                                href={link.href}
                                onClick={() => setMobileMenuOpen(false)}
                                className="block px-3 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800/70 transition-colors"
                            >
                                {link.label}
                            </a>
                        ))}
                        {currentUser && (
                            <button
                                onClick={() => {
                                    setMobileMenuOpen(false);
                                    handleLogout();
                                }}
                                className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium text-red-300 hover:bg-red-950/50 transition-colors"
                            >
                                <LogOut className="w-4 h-4" /> Log Out
                            </button>
                        )}
                    </div>
                )}
            </nav>

            {/* Hero Section */}
            <main className="relative z-10 flex flex-col items-center justify-center min-h-[75vh] sm:min-h-[80vh] px-4 py-12 text-center">

                {/* Badge */}
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full bg-purple-900/30 border border-purple-500/30 text-purple-300 text-[11px] sm:text-xs font-medium mb-6 sm:mb-8 animate-fade-in-up">
                    <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-purple-500"></span>
                    </span>
                    Next-Gen Zero Knowledge Encryption
                </div>

                {/* Headline */}
                <h1 className="text-4xl sm:text-5xl md:text-7xl font-bold tracking-tight mb-6 sm:mb-8 max-w-4xl bg-clip-text text-transparent bg-gradient-to-b from-white via-white to-slate-500 leading-[1.1]">
                    Silent Security. <br />
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400">Complete Control.</span>
                </h1>

                {/* Subheadline */}
                <p className="text-base sm:text-lg md:text-xl text-slate-400 mb-8 sm:mb-12 max-w-2xl leading-relaxed px-2">
                    Your data is encrypted on your device before it ever leaves. We cannot see or access your files — only you hold the key.
                </p>

                {/* CTA Buttons */}
                <div className="flex flex-col sm:flex-row items-center gap-3.5 sm:gap-4 w-full max-w-md sm:max-w-none sm:w-auto">
                    {currentUser ? (
                        <Link to="/vault" className="group w-full sm:w-auto">
                            <ButtonCta
                                label="Continue to Vault"
                                className="w-full sm:w-auto min-w-[200px]"
                            />
                        </Link>
                    ) : (
                        <Link to="/signup" className="group w-full sm:w-auto">
                            <ButtonCta
                                label="Secure Upload"
                                className="w-full sm:w-auto min-w-[200px]"
                            />
                        </Link>
                    )}

                    <Link
                        to={currentUser ? "/vault" : "/login"}
                        className="w-full sm:w-auto px-8 py-3.5 sm:py-4 rounded-xl bg-slate-800/50 border border-slate-700 hover:bg-slate-800/80 hover:border-slate-600 text-white font-semibold backdrop-blur-sm transition-all hover:-translate-y-1 flex items-center justify-center gap-2"
                    >
                        <Eye className="w-5 h-5" />
                        View My Data
                    </Link>
                </div>

                {/* Floaties */}
                <div className="absolute top-1/2 left-10 hidden lg:block animate-float">
                    <div className="p-4 rounded-2xl bg-slate-900/40 border border-slate-800 backdrop-blur-xl shadow-2xl">
                        <Database className="w-6 h-6 text-purple-400 mb-2" />
                        <div className="w-24 h-2 bg-slate-800 rounded-full mb-1" />
                        <div className="w-16 h-2 bg-slate-800 rounded-full" />
                    </div>
                </div>
                <div className="absolute bottom-20 right-10 hidden lg:block animate-float-delayed">
                    <div className="p-4 rounded-2xl bg-slate-900/40 border border-slate-800 backdrop-blur-xl shadow-2xl">
                        <CheckCircle className="w-6 h-6 text-green-400 mb-2" />
                        <div className="text-xs text-slate-400 font-mono">Encrypted</div>
                    </div>
                </div>
            </main>

            {/* How It Works Section */}
            <section id="how-it-works" className="relative z-10 py-16 sm:py-24 px-4 sm:px-6 max-w-7xl mx-auto">
                <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-900/30 border border-blue-500/30 text-blue-300 text-xs font-medium mb-4">
                        <SparklesIcon className="w-3 h-3" />
                        <span>Simple & Transparent</span>
                    </div>
                    <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-white mb-4">
                        How SecureVault Works
                    </h2>
                    <p className="text-slate-400 text-sm sm:text-base">
                        Four simple steps that guarantee nobody — not even us — can ever read your files.
                    </p>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
                    {[
                        {
                            step: "01",
                            icon: Shield,
                            title: "Create Your Vault",
                            desc: "Sign up with email or Google. We generate a unique, anonymous Isolated User Key for your vault.",
                            accent: "text-purple-400 bg-purple-500/10 border-purple-500/20"
                        },
                        {
                            step: "02",
                            icon: KeyRound,
                            title: "Set Master Password",
                            desc: "Choose a strong Master Password. It stays strictly on your device — if forgotten, data cannot be recovered.",
                            accent: "text-amber-400 bg-amber-500/10 border-amber-500/20"
                        },
                        {
                            step: "03",
                            icon: UploadCloud,
                            title: "Encrypt & Upload",
                            desc: "Select any file or snap a photo. Your browser encrypts it with AES-256-GCM before uploading to IPFS & Polygon.",
                            accent: "text-blue-400 bg-blue-500/10 border-blue-500/20"
                        },
                        {
                            step: "04",
                            icon: Unlock,
                            title: "Decrypt Anytime",
                            desc: "Enter your Master Password from any device to decrypt and download your original files securely.",
                            accent: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20"
                        }
                    ].map((item) => (
                        <div key={item.step} className="relative p-6 rounded-2xl bg-slate-900/50 border border-slate-800/80 backdrop-blur-sm hover:border-purple-500/40 transition-all">
                            <div className="flex items-center justify-between mb-5">
                                <div className={`w-11 h-11 rounded-xl flex items-center justify-center border ${item.accent}`}>
                                    <item.icon className="w-5 h-5" />
                                </div>
                                <span className="text-xs font-mono font-bold text-slate-600">STEP {item.step}</span>
                            </div>
                            <h3 className="text-lg font-semibold text-white mb-2">{item.title}</h3>
                            <p className="text-sm text-slate-400 leading-relaxed">{item.desc}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* Architecture Section */}
            <section id="security" className="relative z-10 py-16 sm:py-24 px-4 sm:px-6 max-w-7xl mx-auto">
                <div className="grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">

                    {/* Left: Text Content */}
                    <div className="text-left space-y-6 sm:space-y-8 order-2 lg:order-1">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-900/30 border border-purple-500/30 text-purple-300 text-xs font-medium">
                            <SparklesIcon className="w-3 h-3" />
                            <span>Architecture</span>
                        </div>
                        <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold font-display leading-tight">
                            <span className="text-white">Transparent Security.</span><br />
                            <span className="bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-400">Zero Knowledge.</span>
                        </h2>
                        <p className="text-slate-400 text-base sm:text-lg leading-relaxed max-w-xl">
                            We've reimagined how data storage works. Your files are encrypted individually on your device using keys that only you hold. Our servers only ever see encrypted blobs, never your actual data.
                        </p>

                        <div className="flex flex-col gap-3.5">
                            {[
                                "Client-side Encryption (AES-256-GCM)",
                                "PBKDF2 Key Derivation (600,000 iterations)",
                                "Decentralized Storage Pointers (IPFS + Polygon)"
                            ].map((item, i) => (
                                <div key={i} className="flex items-center gap-3 text-slate-300 text-sm sm:text-base">
                                    <div className="w-6 h-6 rounded-full bg-green-500/10 flex items-center justify-center border border-green-500/20 shrink-0">
                                        <CheckCircle className="w-3.5 h-3.5 text-green-400" />
                                    </div>
                                    <span>{item}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Right: Animation Card */}
                    <div className="relative group order-1 lg:order-2">
                        <div className="absolute -inset-1 bg-gradient-to-r from-purple-600 to-pink-600 rounded-3xl blur-2xl opacity-20 group-hover:opacity-40 transition duration-1000"></div>
                        <div className="relative rounded-3xl border border-white/5 bg-slate-900/10 backdrop-blur-sm p-4 sm:p-8 overflow-hidden">
                            <div className="flex justify-center transform scale-90 sm:scale-100 transition-transform">
                                <DatabaseWithRestApi
                                    className="!bg-transparent"
                                    lightColor="#d8b4fe"
                                />
                            </div>
                        </div>
                    </div>

                </div>
            </section>

            {/* Features Grid */}
            <section id="features" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
                <div className="grid md:grid-cols-3 gap-6 sm:gap-8">
                    {[
                        { icon: Lock, title: "Zero Knowledge", desc: "We can't see your data even if we wanted to. Your keys never leave your device." },
                        { icon: Smartphone, title: "Mobile & Camera Ready", desc: "Responsive on any screen. Snap documents with your phone's rear or front camera and encrypt instantly." },
                        { icon: Globe, title: "Verifiable Integrity", desc: "Every file's SHA-256 hash and IPFS CID is anchored so you can verify your data was never tampered with." }
                    ].map((feature, i) => (
                        <div key={i} className="group p-6 sm:p-8 rounded-3xl bg-slate-900/40 border border-slate-800/50 hover:bg-slate-800/40 hover:border-purple-500/50 transition-all duration-300 shadow-xl shadow-purple-900/10 hover:shadow-2xl hover:shadow-purple-500/30">
                            <div className="w-12 h-12 bg-purple-500/10 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300 shadow-inner shadow-purple-500/20">
                                <feature.icon className="w-6 h-6 text-purple-400" />
                            </div>
                            <h3 className="text-xl font-semibold text-white mb-3">{feature.title}</h3>
                            <p className="text-slate-400 leading-relaxed text-sm">
                                {feature.desc}
                            </p>
                        </div>
                    ))}
                </div>
            </section>

            {/* Zero-Knowledge Promise & User Responsibility Section */}
            <section id="about" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
                <div className="rounded-3xl bg-slate-900/60 border border-slate-800 p-6 sm:p-10 lg:p-12 backdrop-blur-xl">
                    <div className="max-w-3xl mb-10">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-medium mb-4">
                            <ShieldAlert className="w-3.5 h-3.5" />
                            <span>Your Data, Your Responsibility</span>
                        </div>
                        <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
                            What We See vs. What Only You Can Access
                        </h2>
                        <p className="text-slate-400 text-sm sm:text-base leading-relaxed">
                            Because encryption happens exclusively on your device, SecureVault cannot view, mine, share, or recover your uploaded files. You are the sole owner and custodian of your data.
                        </p>
                    </div>

                    <div className="grid md:grid-cols-2 gap-6">
                        <div className="p-6 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-3">
                            <h3 className="text-base font-semibold text-slate-300 flex items-center gap-2">
                                <Eye className="w-4 h-4 text-slate-400" />
                                What the Network Sees
                            </h3>
                            <ul className="space-y-2 text-sm text-slate-400">
                                <li>• Encrypted binary blobs (unreadable without your key)</li>
                                <li>• IPFS Content Identifier (CID) & SHA-256 hash</li>
                                <li>• Your anonymous Isolated User Key</li>
                            </ul>
                        </div>
                        <div className="p-6 rounded-2xl bg-emerald-950/20 border border-emerald-500/30 space-y-3">
                            <h3 className="text-base font-semibold text-emerald-300 flex items-center gap-2">
                                <Lock className="w-4 h-4 text-emerald-400" />
                                What Only You Can Access
                            </h3>
                            <ul className="space-y-2 text-sm text-emerald-100/80">
                                <li>• Your original photos, PDFs, and documents</li>
                                <li>• Your original filenames and file contents</li>
                                <li>• Your Master Password (never stored anywhere)</li>
                            </ul>
                        </div>
                    </div>

                    <div className="mt-6 p-4 rounded-2xl bg-amber-950/30 border border-amber-500/30 flex items-start gap-3">
                        <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                        <p className="text-xs sm:text-sm text-amber-200/90 leading-relaxed">
                            <strong>Important Master Password Notice:</strong> Before creating a Master Password in your Vault, remember that there is <strong>no password recovery</strong>. If you forget your Master Password, your encrypted files are permanently inaccessible.
                        </p>
                    </div>
                </div>
            </section>

            {/* FAQ Section */}
            <section id="faq" className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-20">
                <div className="text-center mb-10">
                    <h2 className="text-3xl sm:text-4xl font-bold text-white mb-3">Frequently Asked Questions</h2>
                    <p className="text-slate-400 text-sm sm:text-base">Everything you need to know about zero-knowledge storage.</p>
                </div>

                <div className="space-y-3">
                    {FAQ_ITEMS.map((item, idx) => {
                        const isOpen = openFaq === idx;
                        return (
                            <div
                                key={idx}
                                className="rounded-2xl bg-slate-900/50 border border-slate-800 overflow-hidden transition-colors"
                            >
                                <button
                                    type="button"
                                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-slate-800/40 transition-colors"
                                >
                                    <span className="font-medium text-sm sm:text-base text-white">{item.q}</span>
                                    <ChevronDown className={`w-5 h-5 text-slate-400 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                                </button>
                                {isOpen && (
                                    <div className="px-5 pb-4 text-xs sm:text-sm text-slate-400 leading-relaxed border-t border-slate-800/60 pt-3">
                                        {item.a}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </section>

            {/* Footer */}
            <footer className="relative z-10 border-t border-slate-800/50 bg-slate-950/50 backdrop-blur-xl">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-12 flex flex-col md:flex-row items-center justify-between gap-6">
                    <div className="flex items-center gap-2">
                        <Shield className="w-5 h-5 text-purple-500" />
                        <span className="text-sm text-slate-400 font-medium">SecureVault &copy; 2026 — Zero-Knowledge Storage</span>
                    </div>
                    <div className="flex gap-6 text-sm text-slate-500">
                        <button type="button" onClick={() => setLegalModal('privacy')} className="hover:text-purple-400 transition-colors">
                            Privacy Notice
                        </button>
                        <button type="button" onClick={() => setLegalModal('terms')} className="hover:text-purple-400 transition-colors">
                            Terms & Responsibility
                        </button>
                    </div>
                </div>
            </footer>

            {/* Privacy / Terms Modal */}
            {legalModal && (
                <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
                        <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                                <FileText className="w-5 h-5 text-purple-400" />
                                <h3 className="text-base sm:text-lg font-bold text-white">
                                    {legalModal === 'privacy' ? 'Zero-Knowledge Privacy Notice' : 'Terms & User Responsibility'}
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setLegalModal(null)}
                                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 text-xs sm:text-sm text-slate-300 leading-relaxed">
                            <p>
                                <strong>Zero-Knowledge Architecture:</strong> All files uploaded to SecureVault are encrypted on your device using AES-256-GCM before transmission. SecureVault cannot access, inspect, or decrypt any uploaded data.
                            </p>
                            <p>
                                <strong>Sole User Responsibility:</strong> Only you can access your encrypted files, and you are solely responsible for the content you upload and for safeguarding your Master Password.
                            </p>
                            <p>
                                <strong>No Password Recovery:</strong> If you forget your Master Password, there is no way to retrieve or access your encrypted data.
                            </p>
                        </div>
                        <div className="p-4 border-t border-slate-800 flex justify-end">
                            <button
                                type="button"
                                onClick={() => setLegalModal(null)}
                                className="px-4 py-2 rounded-lg text-sm font-medium bg-purple-600 hover:bg-purple-500 text-white transition-colors"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* CSS for custom animations */}
            <style>{`
                @keyframes float {
                    0%, 100% { transform: translateY(0); }
                    50% { transform: translateY(-20px); }
                }
                .animate-float { animation: float 6s ease-in-out infinite; }
                .animate-float-delayed { animation: float 6s ease-in-out 3s infinite; }
            `}</style>
        </div>
    );
}
