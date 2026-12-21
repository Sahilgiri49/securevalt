import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Shield, Lock, Eye, Smartphone, Globe, CheckCircle,
    LogOut, LogIn, KeyRound, UploadCloud, Unlock, ShieldAlert,
    Plus, FileText, X, ArrowUpRight
} from 'lucide-react';
import DatabaseWithRestApi from '../components/ui/database-with-rest-api';
import PendulumWipeHero from '../components/ui/pendulum-wipe-hero';
import {
    EDITORIAL_EASE,
    ScrollProgressRule,
    Reveal,
    MarqueeStrip,
    SpotlightCard,
} from '../components/ui/editorial-motion';
import { CipherRingSVG, NetworkMeshSVG, CornerCrosshair } from '../components/ui/vault-motion-svgs';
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

const TICKER_ITEMS = [
    "AES-256-GCM Encryption",
    "Zero-Knowledge Architecture",
    "PBKDF2 · 600,000 Iterations",
    "IPFS + Polygon Integrity",
    "Client-Side Keys Only",
    "No Trackers · No Backdoors",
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
        <div id="top" className="min-h-screen bg-[#0a0a0a] text-[#f5f5f5] overflow-x-hidden font-sans selection:bg-[#f5f5f5]/20 selection:text-[#f5f5f5]">
            <ScrollProgressRule />

            {/* Interactive Pendulum Wipe Hero */}
            <section className="relative z-20">
                <PendulumWipeHero
                    height="100svh"
                    brand="SecureVault"
                    inkColor="#0a0a0a"
                    boneColor="#f5f5f5"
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

            {/* Kinetic Marquee Bridge */}
            <MarqueeStrip items={TICKER_ITEMS} inverted speedSeconds={28} />

            {/* How It Works Section */}
            <section id="how-it-works" className="relative z-10 py-20 sm:py-28 px-4 sm:px-6 max-w-7xl mx-auto overflow-hidden">
                <CipherRingSVG
                    size={520}
                    className="hidden lg:block absolute -right-40 -top-24 opacity-[0.09]"
                />
                <Reveal>
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14 border-b border-neutral-800/80 pb-8">
                        <div className="max-w-xl">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-neutral-400 mb-3">
                                Protocol — 04 Steps
                            </p>
                            <h2 className="font-display text-3xl sm:text-5xl lg:text-6xl uppercase text-[#f5f5f5] leading-[0.94]">
                                How SecureVault Works
                            </h2>
                        </div>
                        <p className="text-neutral-400 text-sm sm:text-base max-w-md leading-relaxed">
                            Four simple steps that guarantee nobody — not even us — can ever read your files.
                        </p>
                    </div>
                </Reveal>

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
                    ].map((item, idx) => (
                        <Reveal key={item.step} delay={idx * 0.08}>
                            <div className="sv-card-invert group relative overflow-hidden h-full p-6 sm:p-7 rounded-2xl bg-[#0a0a0a] border border-neutral-800 cursor-default">
                                <span
                                    aria-hidden="true"
                                    className="sv-invert-ghost pointer-events-none select-none absolute -top-3 right-3 font-display text-7xl text-[#f5f5f5]/[0.05] transition-colors"
                                >
                                    {item.step}
                                </span>
                                <div className="flex items-center justify-between mb-10 relative z-10">
                                    <div className="sv-invert-badge w-11 h-11 rounded-full flex items-center justify-center bg-[#f5f5f5] text-[#0a0a0a] border border-[#f5f5f5] group-hover:scale-110 group-hover:rotate-6 transition-transform duration-300">
                                        <item.icon className="w-5 h-5" />
                                    </div>
                                    <span className="sv-invert-muted text-[11px] font-mono tracking-[0.2em] text-neutral-500">STEP {item.step}</span>
                                </div>
                                <h3 className="font-display text-lg uppercase mb-2 relative z-10">{item.title}</h3>
                                <p className="sv-invert-muted text-sm text-neutral-400 leading-relaxed relative z-10">{item.desc}</p>
                            </div>
                        </Reveal>
                    ))}
                </div>
            </section>

            {/* Architecture Section (Inverted Bone Band for editorial duality) */}
            <section id="security" className="relative z-10 bg-[#f5f5f5] text-[#0a0a0a] border-y border-neutral-300 overflow-hidden">
                <div className="py-20 sm:py-28 px-4 sm:px-6 max-w-7xl mx-auto">
                    <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
                        {/* Left: Text Content */}
                        <div className="text-left space-y-6 sm:space-y-8 order-2 lg:order-1">
                            <Reveal>
                                <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-neutral-600 mb-3">
                                    Architecture
                                </p>
                                <h2 className="font-display text-4xl sm:text-5xl md:text-6xl uppercase leading-[0.92] text-[#0a0a0a]">
                                    Transparent<br />
                                    Security.<br />
                                    <span className="text-neutral-400">Zero Knowledge.</span>
                                </h2>
                            </Reveal>
                            <Reveal delay={0.08}>
                                <p className="text-neutral-600 text-base sm:text-lg leading-relaxed max-w-xl">
                                    We've reimagined how data storage works. Your files are encrypted individually on your device using keys that only you hold. Our servers only ever see encrypted blobs, never your actual data.
                                </p>
                            </Reveal>

                            <div className="flex flex-col gap-3.5 pt-2">
                                {[
                                    "Client-side Encryption (AES-256-GCM)",
                                    "PBKDF2 Key Derivation (600,000 iterations)",
                                    "Decentralized Storage Pointers (IPFS + Polygon)"
                                ].map((item, i) => (
                                    <Reveal key={i} delay={0.14 + i * 0.08} y={16}>
                                        <div className="flex items-center gap-3 text-neutral-900 text-sm sm:text-base font-semibold">
                                            <div className="w-6 h-6 rounded-full bg-[#0a0a0a] text-[#f5f5f5] flex items-center justify-center shrink-0">
                                                <CheckCircle className="w-3.5 h-3.5" />
                                            </div>
                                            <span>{item}</span>
                                        </div>
                                    </Reveal>
                                ))}
                            </div>
                        </div>

                        {/* Right: Architecture Visual */}
                        <Reveal delay={0.12} y={32} className="order-1 lg:order-2">
                            <motion.div
                                whileHover={{ scale: 1.015 }}
                                transition={{ duration: 0.4, ease: EDITORIAL_EASE }}
                                className="rounded-3xl border border-neutral-800 bg-[#0a0a0a] p-4 sm:p-8 overflow-hidden shadow-[0_30px_80px_-20px_rgba(10,10,10,0.55)]"
                            >
                                <div className="flex justify-center transform scale-90 sm:scale-100 transition-transform">
                                    <DatabaseWithRestApi
                                        className="!bg-transparent"
                                        lightColor="#f5f5f5"
                                    />
                                </div>
                            </motion.div>
                        </Reveal>
                    </div>
                </div>
            </section>

            {/* Features Grid */}
            <section id="features" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-20 sm:py-28">
                <div className="grid md:grid-cols-3 gap-6">
                    {[
                        {
                            index: "01",
                            icon: Lock,
                            title: "Zero Knowledge",
                            desc: "We can't see your data even if we wanted to. Your keys never leave your device."
                        },
                        {
                            index: "02",
                            icon: Smartphone,
                            title: "Mobile & Camera Ready",
                            desc: "Responsive on any screen. Snap documents with your phone's rear or front camera and encrypt instantly."
                        },
                        {
                            index: "03",
                            icon: Globe,
                            title: "Verifiable Integrity",
                            desc: "Every file's SHA-256 hash and IPFS CID is anchored so you can verify your data was never tampered with."
                        }
                    ].map((feature, i) => (
                        <Reveal key={i} delay={i * 0.09}>
                            <div className="sv-card-invert group h-full p-7 sm:p-9 rounded-2xl bg-[#0a0a0a] border border-neutral-800 cursor-default">
                                <div className="flex items-center justify-between mb-8">
                                    <div className="sv-invert-badge w-12 h-12 rounded-full bg-neutral-900 border border-neutral-700 text-[#f5f5f5] flex items-center justify-center group-hover:scale-110 group-hover:rotate-6 transition-all duration-300">
                                        <feature.icon className="w-5 h-5" />
                                    </div>
                                    <span className="sv-invert-muted text-[11px] font-mono tracking-[0.2em] text-neutral-500">{feature.index} / 03</span>
                                </div>
                                <h3 className="font-display text-xl uppercase mb-3">{feature.title}</h3>
                                <p className="sv-invert-muted text-neutral-400 leading-relaxed text-sm">
                                    {feature.desc}
                                </p>
                            </div>
                        </Reveal>
                    ))}
                </div>
            </section>

            {/* Zero-Knowledge Promise & User Responsibility Section */}
            <section id="about" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pb-20 sm:pb-28">
                <Reveal>
                    <div className="relative overflow-hidden rounded-3xl bg-neutral-950 border border-neutral-800 p-6 sm:p-10 lg:p-14">
                        <CornerCrosshair className="absolute top-6 right-6" />
                        <CornerCrosshair className="absolute bottom-6 left-6" />
                        <div className="max-w-3xl mb-10">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-neutral-400 mb-3 flex items-center gap-2">
                                <ShieldAlert className="w-3.5 h-3.5" />
                                <span>Your Data, Your Responsibility</span>
                            </p>
                            <h2 className="font-display text-3xl sm:text-4xl md:text-5xl uppercase text-[#f5f5f5] mb-4 leading-[0.94]">
                                What We See vs.<br />What Only You Access
                            </h2>
                            <p className="text-neutral-400 text-sm sm:text-base leading-relaxed">
                                Because encryption happens exclusively on your device, SecureVault cannot view, mine, share, or recover your uploaded files. You are the sole owner and custodian of your data.
                            </p>
                        </div>

                        <div className="grid md:grid-cols-2 gap-6">
                            <SpotlightCard className="p-7 rounded-2xl bg-[#0a0a0a] border border-neutral-800">
                                <h3 className="text-sm font-bold uppercase tracking-[0.16em] text-neutral-300 flex items-center gap-2 mb-4">
                                    <Eye className="w-4 h-4 text-neutral-400" />
                                    What the Network Sees
                                </h3>
                                <ul className="space-y-2.5 text-sm text-neutral-400">
                                    <li>• Encrypted binary blobs (unreadable without your key)</li>
                                    <li>• IPFS Content Identifier (CID) &amp; SHA-256 hash</li>
                                    <li>• Your anonymous Isolated User Key</li>
                                </ul>
                            </SpotlightCard>
                            <SpotlightCard inverted className="p-7 rounded-2xl bg-[#f5f5f5] text-[#0a0a0a] border border-neutral-300">
                                <h3 className="text-sm font-bold uppercase tracking-[0.16em] flex items-center gap-2 mb-4">
                                    <Lock className="w-4 h-4" />
                                    What Only You Can Access
                                </h3>
                                <ul className="space-y-2.5 text-sm text-neutral-700 font-medium">
                                    <li>• Your original photos, PDFs, and documents</li>
                                    <li>• Your original filenames and file contents</li>
                                    <li>• Your Master Password (never stored anywhere)</li>
                                </ul>
                            </SpotlightCard>
                        </div>

                        <div className="mt-6 p-4 sm:p-5 rounded-2xl bg-[#0a0a0a]/80 border border-neutral-700/80 flex items-start gap-3">
                            <ShieldAlert className="w-5 h-5 text-[#f5f5f5] shrink-0 mt-0.5" />
                            <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
                                <strong className="text-[#f5f5f5]">Important Master Password Notice:</strong> Before creating a Master Password in your Vault, remember that there is <strong className="text-[#f5f5f5]">no password recovery</strong>. If you forget your Master Password, your encrypted files are permanently inaccessible.
                            </p>
                        </div>
                        <div className="mt-8 pt-6 border-t border-neutral-800/80 opacity-65">
                            <NetworkMeshSVG />
                        </div>
                    </div>
                </Reveal>
            </section>

            {/* FAQ Section */}
            <section id="faq" className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 pb-20 sm:pb-28">
                <Reveal>
                    <div className="text-center mb-12">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-neutral-400 mb-3">FAQ</p>
                        <h2 className="font-display text-3xl sm:text-5xl uppercase text-[#f5f5f5] mb-3">
                            Questions &amp; Answers
                        </h2>
                        <p className="text-neutral-400 text-sm sm:text-base">Everything you need to know about zero-knowledge storage.</p>
                    </div>
                </Reveal>

                <div className="divide-y divide-neutral-800 border-y border-neutral-800">
                    {FAQ_ITEMS.map((item, idx) => {
                        const isOpen = openFaq === idx;
                        return (
                            <div key={idx}>
                                <button
                                    type="button"
                                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                                    className="w-full py-5 sm:py-6 text-left flex items-center justify-between gap-4 group"
                                >
                                    <span className="font-semibold text-sm sm:text-base text-[#f5f5f5] group-hover:translate-x-1 transition-transform">
                                        {item.q}
                                    </span>
                                    <motion.span
                                        animate={{ rotate: isOpen ? 45 : 0 }}
                                        transition={{ duration: 0.25, ease: EDITORIAL_EASE }}
                                        className="w-8 h-8 rounded-full border border-neutral-700 flex items-center justify-center shrink-0 text-neutral-300 group-hover:border-[#f5f5f5] group-hover:text-[#f5f5f5] transition-colors"
                                    >
                                        <Plus className="w-4 h-4" />
                                    </motion.span>
                                </button>
                                <AnimatePresence initial={false}>
                                    {isOpen && (
                                        <motion.div
                                            key="content"
                                            initial={{ height: 0, opacity: 0 }}
                                            animate={{ height: "auto", opacity: 1 }}
                                            exit={{ height: 0, opacity: 0 }}
                                            transition={{ duration: 0.3, ease: EDITORIAL_EASE }}
                                            className="overflow-hidden"
                                        >
                                            <div className="pb-6 text-xs sm:text-sm text-neutral-400 leading-relaxed max-w-3xl">
                                                {item.a}
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        );
                    })}
                </div>
            </section>

            {/* Closing CTA Band (Inverted White Editorial Banner) */}
            <section className="relative z-10 overflow-hidden bg-[#f5f5f5] text-[#0a0a0a] border-t border-neutral-300">
                <CipherRingSVG
                    inverted
                    size={420}
                    className="hidden md:block absolute -left-28 top-1/2 -translate-y-1/2 opacity-15"
                />
                <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24 flex flex-col lg:flex-row items-start lg:items-end justify-between gap-8">
                    <Reveal>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-neutral-600 mb-3">
                            Ready When You Are
                        </p>
                        <h2 className="font-display text-4xl sm:text-6xl md:text-7xl uppercase leading-[0.9]">
                            Lock Down<br />Your Data.
                        </h2>
                    </Reveal>
                    <Reveal delay={0.1} className="flex flex-col sm:items-end gap-4">
                        <p className="text-neutral-600 text-sm sm:text-base max-w-sm lg:text-right">
                            Create a zero-knowledge vault in seconds and keep full cryptographic ownership of your files.
                        </p>
                        <Link
                            to={currentUser ? "/vault" : "/signup"}
                            className="sv-btn-wipe group inline-flex items-center gap-2.5 px-8 py-4 rounded-full bg-[#0a0a0a] text-[#f5f5f5] font-semibold transition-transform hover:-translate-y-0.5 shrink-0"
                        >
                            {currentUser ? "Open My Vault" : "Create Free Account"}
                            <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                        </Link>
                    </Reveal>
                </div>
            </section>

            {/* Footer */}
            <footer className="relative z-10 border-t border-neutral-800 bg-[#0a0a0a]">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 flex flex-col md:flex-row items-center justify-between gap-6">
                    <div className="flex items-center gap-2.5">
                        <Shield className="w-4 h-4 text-[#f5f5f5]" />
                        <span className="text-xs uppercase tracking-[0.22em] text-neutral-400 font-semibold">
                            SecureVault &copy; 2026
                        </span>
                    </div>
                    <div className="flex gap-6 text-xs uppercase tracking-[0.16em] text-neutral-400 font-medium">
                        <button type="button" onClick={() => setLegalModal('privacy')} className="hover:text-[#f5f5f5] transition-colors">
                            Privacy Notice
                        </button>
                        <button type="button" onClick={() => setLegalModal('terms')} className="hover:text-[#f5f5f5] transition-colors">
                            Terms &amp; Responsibility
                        </button>
                    </div>
                </div>
            </footer>

            {/* Privacy / Terms Modal */}
            <AnimatePresence>
                {legalModal && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
                        onClick={() => setLegalModal(null)}
                    >
                        <motion.div
                            initial={{ opacity: 0, scale: 0.96, y: 12 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.96, y: 12 }}
                            transition={{ duration: 0.25, ease: EDITORIAL_EASE }}
                            onClick={(e) => e.stopPropagation()}
                            className="bg-[#0a0a0a] border border-neutral-700 rounded-2xl max-w-lg w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden"
                        >
                            <div className="p-4 sm:p-5 border-b border-neutral-800 flex items-center justify-between">
                                <div className="flex items-center gap-2.5">
                                    <FileText className="w-5 h-5 text-[#f5f5f5]" />
                                    <h3 className="text-base sm:text-lg font-bold text-[#f5f5f5]">
                                        {legalModal === 'privacy' ? 'Zero-Knowledge Privacy Notice' : 'Terms & User Responsibility'}
                                    </h3>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setLegalModal(null)}
                                    className="p-1.5 rounded-full text-neutral-400 hover:text-[#f5f5f5] hover:bg-neutral-800 transition-colors"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                            <div className="p-4 sm:p-6 overflow-y-auto space-y-4 text-xs sm:text-sm text-neutral-300 leading-relaxed">
                                <p>
                                    <strong className="text-[#f5f5f5]">Zero-Knowledge Architecture:</strong> All files uploaded to SecureVault are encrypted on your device using AES-256-GCM before transmission. SecureVault cannot access, inspect, or decrypt any uploaded data.
                                </p>
                                <p>
                                    <strong className="text-[#f5f5f5]">Sole User Responsibility:</strong> Only you can access your encrypted files, and you are solely responsible for the content you upload and for safeguarding your Master Password.
                                </p>
                                <p>
                                    <strong className="text-[#f5f5f5]">No Password Recovery:</strong> If you forget your Master Password, there is no way to retrieve or access your encrypted data.
                                </p>
                            </div>
                            <div className="p-4 border-t border-neutral-800 flex justify-end">
                                <button
                                    type="button"
                                    onClick={() => setLegalModal(null)}
                                    className="px-5 py-2 rounded-full text-sm font-semibold bg-[#f5f5f5] text-[#0a0a0a] hover:bg-white transition-colors"
                                >
                                    Close
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
