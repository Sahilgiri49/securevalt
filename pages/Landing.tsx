import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Shield, Lock, Smartphone, Globe, CheckCircle, SparklesIcon, LogOut, LogIn } from 'lucide-react';
import NeuralBackground from '../components/ui/flow-field-background';
import DatabaseWithRestApi from '../components/ui/database-with-rest-api';
import PendulumWipeHero from '../components/ui/pendulum-wipe-hero';
import { useAuth } from '../context/AuthContext';

export default function Landing() {
    const { currentUser, logout } = useAuth();
    const navigate = useNavigate();
    
    const handleLogout = async () => {
        try {
            await logout();
        } catch (error) {
            console.error("Failed to log out", error);
        }
    };

    const handleCtaClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
        e.preventDefault();
        navigate(currentUser ? '/vault' : '/signup');
    };

    return (
        <div id="top" className="min-h-screen bg-slate-950 text-slate-50 overflow-x-hidden font-sans selection:bg-purple-500/30">

            {/* Interactive Pendulum Wipe Hero */}
            <section className="relative z-20">
                <PendulumWipeHero
                    height="100svh"
                    brand="SecureVault"
                    inkColor="#020617"
                    boneColor="#f1f5f9"
                    charm="/vault-charm.svg"
                    links={[
                        { label: "Architecture", href: "#architecture" },
                        { label: "Features", href: "#features" },
                        { label: "Security", href: "#security" },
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
                    tagline="Your data is encrypted before it leaves your device. No trackers, no ads, no backdoors."
                    ctaLabel={currentUser ? "Open my Vault" : "Get Started Free"}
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

            {/* Lower Content Wrapper with Dynamic Background */}
            <div className="relative">
                <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
                    <NeuralBackground
                        color="#a855f7" // Purple-500
                        speed={0.8}
                        particleCount={600}
                        trailOpacity={0.15}
                    />
                </div>

            {/* Architecture Section */}
            <section id="architecture" className="relative z-10 py-24 px-6 max-w-7xl mx-auto">
                <div className="grid lg:grid-cols-2 gap-16 items-center">

                    {/* Left: Text Content */}
                    <div className="text-left space-y-8 order-2 lg:order-1">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-900/30 border border-purple-500/30 text-purple-300 text-xs font-medium">
                            <SparklesIcon className="w-3 h-3" />
                            <span>Architecture</span>
                        </div>
                        <h2 className="text-4xl md:text-5xl font-bold font-display leading-tight">
                            <span className="text-white">Transparent Security.</span><br />
                            <span className="bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-400">Zero Knowledge.</span>
                        </h2>
                        <p className="text-slate-400 text-lg leading-relaxed max-w-xl">
                            We've reimagined how data storage works. Your files are encrypted individually on your device using keys that only you hold. Our servers only ever see encrypted blobs, never your actual data.
                        </p>

                        <div className="flex flex-col gap-4">
                            {[
                                "Client-side Encryption (AES-256-GCM)",
                                "PBKDF2 Key Derivation (600k iterations)",
                                "Decentralized Storage Pointers"
                            ].map((item, i) => (
                                <div key={i} className="flex items-center gap-3 text-slate-300">
                                    <div className="w-6 h-6 rounded-full bg-green-500/10 flex items-center justify-center border border-green-500/20">
                                        <CheckCircle className="w-3 h-3 text-green-400" />
                                    </div>
                                    <span>{item}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Right: Animation Card */}
                    <div className="relative group order-1 lg:order-2">
                        {/* Glow Effects */}
                        <div className="absolute -inset-1 bg-gradient-to-r from-purple-600 to-pink-600 rounded-3xl blur-2xl opacity-20 group-hover:opacity-40 transition duration-1000"></div>
                        <div className="relative rounded-3xl border border-white/5 bg-slate-900/10 backdrop-blur-sm p-8 overflow-hidden">

                            {/* The Animation Component */}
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

            {/* Features Grid (Minimal) */}
            <section id="features" className="relative z-10 max-w-7xl mx-auto px-6 py-24">
                <div className="grid md:grid-cols-3 gap-8">
                    {[
                        { icon: Lock, title: "Zero Knowledge", desc: "We can't see your data even if we wanted to. Your keys never leave your device." },
                        { icon: Smartphone, title: "Any Device", desc: "Access your encrypted vault from anywhere. Your salt is stored securely on the cloud." },
                        { icon: Globe, title: "Open Source", desc: "Auditable code. No hidden backdoors. Verify the security yourself." }
                    ].map((feature, i) => (
                        <div key={i} className="group p-8 rounded-3xl bg-slate-900/40 border border-slate-800/50 hover:bg-slate-800/40 hover:border-purple-500/50 transition-all duration-300 shadow-xl shadow-purple-900/10 hover:shadow-2xl hover:shadow-purple-500/30">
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

            {/* Security Anchor Section */}
            <section id="security" className="relative z-10 max-w-7xl mx-auto px-6 pb-24 text-center">
                <div className="p-10 rounded-3xl bg-slate-900/50 border border-slate-800/60 backdrop-blur-xl">
                    <h2 className="text-3xl font-bold text-white mb-4">Ready to lock down your data?</h2>
                    <p className="text-slate-400 max-w-xl mx-auto mb-8">
                        Create a zero-knowledge vault in seconds and keep full cryptographic ownership of your files.
                    </p>
                    <Link
                        to={currentUser ? "/vault" : "/signup"}
                        className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full bg-slate-100 text-slate-950 font-semibold hover:bg-white transition-all hover:-translate-y-0.5"
                    >
                        <Shield className="w-4 h-4" />
                        {currentUser ? "Open My Vault" : "Create Free Account"}
                    </Link>
                </div>
            </section>
            </div>

            {/* Footer */}
            <footer className="relative z-10 border-t border-slate-800/50 bg-slate-950/50 backdrop-blur-xl">
                <div className="max-w-7xl mx-auto px-6 py-12 flex flex-col md:flex-row items-center justify-between gap-6">
                    <div className="flex items-center gap-2">
                        <Shield className="w-5 h-5 text-purple-500" />
                        <span className="text-sm text-slate-400 font-medium">SecureVault &copy; 2026</span>
                    </div>
                    <div className="flex gap-6 text-sm text-slate-500">
                        <a href="#" className="hover:text-purple-400 transition-colors">Privacy</a>
                        <a href="#" className="hover:text-purple-400 transition-colors">Terms</a>
                        <a href="#" className="hover:text-purple-400 transition-colors">GitHub</a>
                    </div>
                </div>
            </footer>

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
