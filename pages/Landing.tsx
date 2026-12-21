import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
    Shield, Lock, Eye, Smartphone, Globe, CheckCircle,
    LogOut, LogIn, KeyRound, UploadCloud, Unlock, ShieldAlert,
    ChevronDown, FileText, X, ArrowUpRight
} from 'lucide-react';
import DatabaseWithRestApi from '../components/ui/database-with-rest-api';
import PendulumWipeHero from '../components/ui/pendulum-wipe-hero';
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
    const navigate = useNavigate();
    const toast = useToast();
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

    const handleCtaClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
        e.preventDefault();
        navigate(currentUser ? '/vault' : '/signup');
    };

    return (
        <div id="top" className="min-h-screen bg-[#020617] text-[#f1f5f9] overflow-x-hidden font-sans selection:bg-[#f1f5f9]/20 selection:text-[#f1f5f9]">

            {/* Interactive Pendulum Wipe Hero */}
            <section className="relative z-20 border-b border-slate-800/80">
                <PendulumWipeHero
                    height="100svh"
                    brand="SecureVault"
                    inkColor="#020617"
                    boneColor="#f1f5f9"
                    charm="/vault-charm.svg"
                    links={[
                        { label: "How It Works", href: "#how-it-works" },
                        { label: "Security", href: "#security" },
                        { label: "Features", href: "#features" },
                        { label: "FAQ", href: "#faq" },
                    ]}
                    questions={[
                        "WHO READS\nYOUR FILES?",
                        "TRUSTING\nTHE CLOUD?",
                        "DATA LEFT\nEXPOSED?",
                    ]}
                    answers={[
                        "ONLY\nYOU.",
                        "ZERO\nKNOWLEDGE.",
                        "LOCKED\nEND-TO-END.",
                    ]}
                    tagline="Your data is encrypted on your device before it ever leaves. No trackers, no ads, no backdoors."
                    ctaLabel={currentUser ? "Open My Vault" : "Get Started Free"}
                    ctaHref={currentUser ? "/vault" : "/signup"}
                    onCtaClick={handleCtaClick}
                    renderTools={({ fg, bg, tabIndex }) => (
                        currentUser ? (
                            <>
                                <button
                                    type="button"
                                    className="pwh-tool"
                                    tabIndex={tabIndex}
                                    onClick={() => navigate('/vault')}
                                    style={{ background: fg, color: bg }}
                                >
                                    <Shield aria-hidden="true" />
                                    <span className="pwh-tool-label">Go to Vault</span>
                                </button>
                                <button
                                    type="button"
                                    className="pwh-tool"
                                    tabIndex={tabIndex}
                                    onClick={handleLogout}
                                    aria-label="Log Out"
                                >
                                    <LogOut aria-hidden="true" />
                                    <span className="pwh-tool-label">Log Out</span>
                                </button>
                            </>
                        ) : (
                            <>
                                <button
                                    type="button"
                                    className="pwh-tool"
                                    tabIndex={tabIndex}
                                    onClick={() => navigate('/login')}
                                    aria-label="Log In"
                                >
                                    <LogIn aria-hidden="true" />
                                    <span className="pwh-tool-label">Log In</span>
                                </button>
                                <button
                                    type="button"
                                    className="pwh-tool"
                                    tabIndex={tabIndex}
                                    onClick={() => navigate('/signup')}
                                    style={{ background: fg, color: bg }}
                                >
                                    <Shield aria-hidden="true" />
                                    <span className="pwh-tool-label">Sign Up</span>
                                </button>
                            </>
                        )
                    )}
                />
            </section>

            {/* How It Works Section */}
            <section id="how-it-works" className="relative z-10 py-20 sm:py-28 px-4 sm:px-6 max-w-7xl mx-auto">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14 border-b border-slate-800/80 pb-8">
                    <div className="max-w-xl">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-slate-400 mb-3">
                            Protocol
                        </p>
                        <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-[#f1f5f9]">
                            How SecureVault Works
                        </h2>
                    </div>
                    <p className="text-slate-400 text-sm sm:text-base max-w-md leading-relaxed">
                        Four simple steps that guarantee nobody — not even us — can ever read your files.
                    </p>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    {[
                        {
                            step: "01",
                            icon: Shield,
                            title: "Create Your Vault",
                            desc: "Sign up with email or Google. We generate a unique, anonymous Isolated User Key for your vault.",
                        },
                        {
                            step: "02",
                            icon: KeyRound,
                            title: "Set Master Password",
                            desc: "Choose a strong Master Password. It stays strictly on your device — if forgotten, data cannot be recovered.",
                        },
                        {
                            step: "03",
                            icon: UploadCloud,
                            title: "Encrypt & Upload",
                            desc: "Select any file or snap a photo. Your browser encrypts it with AES-256-GCM before uploading to IPFS & Polygon.",
                        },
                        {
                            step: "04",
                            icon: Unlock,
                            title: "Decrypt Anytime",
                            desc: "Enter your Master Password from any device to decrypt and download your original files securely.",
                        }
                    ].map((item) => (
                        <div
                            key={item.step}
                            className="group p-6 rounded-2xl bg-slate-900/40 border border-slate-800 hover:border-slate-500/60 transition-colors"
                        >
                            <div className="flex items-center justify-between mb-8">
                                <div className="w-11 h-11 rounded-full flex items-center justify-center bg-[#f1f5f9] text-[#020617] group-hover:scale-105 transition-transform">
                                    <item.icon className="w-5 h-5" />
                                </div>
                                <span className="text-xs font-mono tracking-widest text-slate-500">{item.step}</span>
                            </div>
                            <h3 className="text-lg font-semibold text-[#f1f5f9] mb-2">{item.title}</h3>
                            <p className="text-sm text-slate-400 leading-relaxed">{item.desc}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* Architecture Section (Inverted Bone Band for editorial contrast) */}
            <section id="security" className="relative z-10 bg-[#f1f5f9] text-[#020617] border-y border-slate-300">
                <div className="py-20 sm:py-28 px-4 sm:px-6 max-w-7xl mx-auto">
                    <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
                        {/* Left: Text Content */}
                        <div className="text-left space-y-6 sm:space-y-8 order-2 lg:order-1">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-slate-600">
                                Architecture
                            </p>
                            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight leading-[1.08] text-[#020617]">
                                Transparent Security.<br />
                                <span className="text-slate-500">Zero Knowledge.</span>
                            </h2>
                            <p className="text-slate-600 text-base sm:text-lg leading-relaxed max-w-xl">
                                We've reimagined how data storage works. Your files are encrypted individually on your device using keys that only you hold. Our servers only ever see encrypted blobs, never your actual data.
                            </p>

                            <div className="flex flex-col gap-3.5 pt-2">
                                {[
                                    "Client-side Encryption (AES-256-GCM)",
                                    "PBKDF2 Key Derivation (600,000 iterations)",
                                    "Decentralized Storage Pointers (IPFS + Polygon)"
                                ].map((item, i) => (
                                    <div key={i} className="flex items-center gap-3 text-slate-800 text-sm sm:text-base font-medium">
                                        <div className="w-6 h-6 rounded-full bg-[#020617] text-[#f1f5f9] flex items-center justify-center shrink-0">
                                            <CheckCircle className="w-3.5 h-3.5" />
                                        </div>
                                        <span>{item}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Right: Architecture Visual */}
                        <div className="relative order-1 lg:order-2">
                            <div className="rounded-3xl border border-slate-800 bg-[#020617] p-4 sm:p-8 overflow-hidden shadow-2xl">
                                <div className="flex justify-center transform scale-90 sm:scale-100 transition-transform">
                                    <DatabaseWithRestApi
                                        className="!bg-transparent"
                                        lightColor="#f1f5f9"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Features Grid */}
            <section id="features" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-20 sm:py-28">
                <div className="grid md:grid-cols-3 gap-6">
                    {[
                        { icon: Lock, title: "Zero Knowledge", desc: "We can't see your data even if we wanted to. Your keys never leave your device." },
                        { icon: Smartphone, title: "Mobile & Camera Ready", desc: "Responsive on any screen. Snap documents with your phone's rear or front camera and encrypt instantly." },
                        { icon: Globe, title: "Verifiable Integrity", desc: "Every file's SHA-256 hash and IPFS CID is anchored so you can verify your data was never tampered with." }
                    ].map((feature, i) => (
                        <div
                            key={i}
                            className="group p-7 sm:p-8 rounded-2xl bg-slate-900/40 border border-slate-800 hover:border-slate-500/60 transition-colors"
                        >
                            <div className="w-11 h-11 rounded-full bg-slate-800/80 border border-slate-700 flex items-center justify-center mb-6 group-hover:bg-[#f1f5f9] group-hover:text-[#020617] transition-colors">
                                <feature.icon className="w-5 h-5" />
                            </div>
                            <h3 className="text-xl font-semibold text-[#f1f5f9] mb-3">{feature.title}</h3>
                            <p className="text-slate-400 leading-relaxed text-sm">
                                {feature.desc}
                            </p>
                        </div>
                    ))}
                </div>
            </section>

            {/* Zero-Knowledge Promise & User Responsibility Section */}
            <section id="about" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pb-20 sm:pb-24">
                <div className="rounded-3xl bg-slate-900/50 border border-slate-800 p-6 sm:p-10 lg:p-12">
                    <div className="max-w-3xl mb-10">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-slate-400 mb-3 flex items-center gap-2">
                            <ShieldAlert className="w-3.5 h-3.5" />
                            <span>Your Data, Your Responsibility</span>
                        </p>
                        <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#f1f5f9] mb-4">
                            What We See vs. What Only You Can Access
                        </h2>
                        <p className="text-slate-400 text-sm sm:text-base leading-relaxed">
                            Because encryption happens exclusively on your device, SecureVault cannot view, mine, share, or recover your uploaded files. You are the sole owner and custodian of your data.
                        </p>
                    </div>

                    <div className="grid md:grid-cols-2 gap-6">
                        <div className="p-6 rounded-2xl bg-[#020617] border border-slate-800 space-y-3">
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
                        <div className="p-6 rounded-2xl bg-[#f1f5f9] text-[#020617] border border-slate-300 space-y-3">
                            <h3 className="text-base font-semibold flex items-center gap-2">
                                <Lock className="w-4 h-4" />
                                What Only You Can Access
                            </h3>
                            <ul className="space-y-2 text-sm text-slate-700">
                                <li>• Your original photos, PDFs, and documents</li>
                                <li>• Your original filenames and file contents</li>
                                <li>• Your Master Password (never stored anywhere)</li>
                            </ul>
                        </div>
                    </div>

                    <div className="mt-6 p-4 rounded-2xl bg-slate-950/80 border border-slate-700/80 flex items-start gap-3">
                        <ShieldAlert className="w-5 h-5 text-slate-300 shrink-0 mt-0.5" />
                        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                            <strong className="text-[#f1f5f9]">Important Master Password Notice:</strong> Before creating a Master Password in your Vault, remember that there is <strong className="text-[#f1f5f9]">no password recovery</strong>. If you forget your Master Password, your encrypted files are permanently inaccessible.
                        </p>
                    </div>
                </div>
            </section>

            {/* FAQ Section */}
            <section id="faq" className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 pb-20 sm:pb-24">
                <div className="text-center mb-10">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-slate-400 mb-3">FAQ</p>
                    <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#f1f5f9] mb-3">Frequently Asked Questions</h2>
                    <p className="text-slate-400 text-sm sm:text-base">Everything you need to know about zero-knowledge storage.</p>
                </div>

                <div className="divide-y divide-slate-800 border-y border-slate-800">
                    {FAQ_ITEMS.map((item, idx) => {
                        const isOpen = openFaq === idx;
                        return (
                            <div key={idx}>
                                <button
                                    type="button"
                                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                                    className="w-full py-5 text-left flex items-center justify-between gap-4 hover:text-white transition-colors"
                                >
                                    <span className="font-medium text-sm sm:text-base text-[#f1f5f9]">{item.q}</span>
                                    <ChevronDown className={`w-5 h-5 text-slate-400 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                                </button>
                                {isOpen && (
                                    <div className="pb-5 text-xs sm:text-sm text-slate-400 leading-relaxed max-w-3xl">
                                        {item.a}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </section>

            {/* Closing CTA Band */}
            <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pb-20">
                <div className="rounded-3xl bg-[#f1f5f9] text-[#020617] p-8 sm:p-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                    <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-slate-600 mb-2">Get Started</p>
                        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Ready to lock down your data?</h2>
                        <p className="text-slate-600 text-sm sm:text-base mt-1">
                            Create a zero-knowledge vault in seconds and keep full cryptographic ownership of your files.
                        </p>
                    </div>
                    <Link
                        to={currentUser ? "/vault" : "/signup"}
                        className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#020617] text-[#f1f5f9] font-semibold hover:bg-slate-800 transition-all hover:-translate-y-0.5 shrink-0"
                    >
                        {currentUser ? "Open My Vault" : "Create Free Account"}
                        <ArrowUpRight className="w-4 h-4" />
                    </Link>
                </div>
            </section>

            {/* Footer */}
            <footer className="relative z-10 border-t border-slate-800 bg-[#020617]">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 flex flex-col md:flex-row items-center justify-between gap-6">
                    <div className="flex items-center gap-2.5">
                        <Shield className="w-4 h-4 text-[#f1f5f9]" />
                        <span className="text-xs uppercase tracking-[0.2em] text-slate-400 font-semibold">
                            SecureVault &copy; 2026
                        </span>
                    </div>
                    <div className="flex gap-6 text-xs uppercase tracking-[0.14em] text-slate-400 font-medium">
                        <button type="button" onClick={() => setLegalModal('privacy')} className="hover:text-[#f1f5f9] transition-colors">
                            Privacy Notice
                        </button>
                        <button type="button" onClick={() => setLegalModal('terms')} className="hover:text-[#f1f5f9] transition-colors">
                            Terms &amp; Responsibility
                        </button>
                    </div>
                </div>
            </footer>

            {/* Privacy / Terms Modal */}
            {legalModal && (
                <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-[#020617] border border-slate-700 rounded-2xl max-w-lg w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
                        <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                                <FileText className="w-5 h-5 text-[#f1f5f9]" />
                                <h3 className="text-base sm:text-lg font-bold text-[#f1f5f9]">
                                    {legalModal === 'privacy' ? 'Zero-Knowledge Privacy Notice' : 'Terms & User Responsibility'}
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setLegalModal(null)}
                                className="p-1.5 rounded-full text-slate-400 hover:text-[#f1f5f9] hover:bg-slate-800 transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 text-xs sm:text-sm text-slate-300 leading-relaxed">
                            <p>
                                <strong className="text-[#f1f5f9]">Zero-Knowledge Architecture:</strong> All files uploaded to SecureVault are encrypted on your device using AES-256-GCM before transmission. SecureVault cannot access, inspect, or decrypt any uploaded data.
                            </p>
                            <p>
                                <strong className="text-[#f1f5f9]">Sole User Responsibility:</strong> Only you can access your encrypted files, and you are solely responsible for the content you upload and for safeguarding your Master Password.
                            </p>
                            <p>
                                <strong className="text-[#f1f5f9]">No Password Recovery:</strong> If you forget your Master Password, there is no way to retrieve or access your encrypted data.
                            </p>
                        </div>
                        <div className="p-4 border-t border-slate-800 flex justify-end">
                            <button
                                type="button"
                                onClick={() => setLegalModal(null)}
                                className="px-5 py-2 rounded-full text-sm font-semibold bg-[#f1f5f9] text-[#020617] hover:bg-white transition-colors"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
