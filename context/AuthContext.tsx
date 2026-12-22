import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
    User,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    sendEmailVerification,
    GoogleAuthProvider,
    signInWithPopup
} from 'firebase/auth';
import { auth } from '../lib/firebase';
import { deriveUserVaultKey } from '../services/cryptoService';

interface AuthContextType {
    currentUser: User | null;
    userKey: string | null;
    signup: (email: string, password: string) => Promise<any>;
    login: (email: string, password: string) => Promise<any>;
    logout: () => Promise<void>;
    loginWithGoogle: () => Promise<any>;
    sendEmailVerification: (user: User) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function useAuth() {
    return useContext(AuthContext)!;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [userKey, setUserKey] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const authSeqRef = useRef(0);

    function signup(email: string, password: string) {
        return createUserWithEmailAndPassword(auth, email, password);
    }

    async function login(email: string, password: string) {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        await userCredential.user.reload();
        const activeUser = auth.currentUser;

        if (!activeUser || !activeUser.emailVerified) {
            authSeqRef.current += 1;
            await signOut(auth);
            setCurrentUser(null);
            setUserKey(null);
            throw new Error("Please verify your email address to log in. Check your inbox.");
        }

        const seq = ++authSeqRef.current;
        const key = await deriveUserVaultKey(activeUser.uid);
        if (seq === authSeqRef.current) {
            setUserKey(key);
            setCurrentUser(activeUser);
        }
        return userCredential;
    }

    async function logout() {
        authSeqRef.current += 1;
        if (typeof window !== 'undefined') {
            Object.keys(sessionStorage).forEach((k) => {
                if (k.startsWith('sv_session_pw_') || k.startsWith('sv_remember_pw_')) {
                    sessionStorage.removeItem(k);
                }
            });
        }
        await signOut(auth);
        setUserKey(null);
        setCurrentUser(null);
    }

    async function loginWithGoogle() {
        const provider = new GoogleAuthProvider();
        provider.setCustomParameters({
            prompt: 'select_account'
        });
        const userCredential = await signInWithPopup(auth, provider);
        await userCredential.user.reload();
        const activeUser = auth.currentUser;

        if (!activeUser) {
            throw new Error("Google sign-in failed to establish a session.");
        }

        const seq = ++authSeqRef.current;
        const key = await deriveUserVaultKey(activeUser.uid);
        if (seq === authSeqRef.current) {
            setUserKey(key);
            setCurrentUser(activeUser);
        }
        return userCredential;
    }

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            const seq = ++authSeqRef.current;
            if (user) {
                try {
                    // Force a network check to ensure the token isn't just cached locally
                    // from a user that was already deleted on the server backend.
                    await user.reload();
                    if (seq !== authSeqRef.current) return;

                    const activeUser = auth.currentUser;
                    if (activeUser && activeUser.emailVerified) {
                        const key = await deriveUserVaultKey(activeUser.uid);
                        if (seq !== authSeqRef.current) return;
                        setUserKey(key);
                        setCurrentUser(activeUser);
                    } else {
                        // Do not expose unverified users to route guards (also avoids
                        // interrupting signup's sendEmailVerification flow before logout).
                        setCurrentUser(null);
                        setUserKey(null);
                    }
                } catch (error) {
                    if (seq !== authSeqRef.current) return;
                    console.error("User validation failed, likely deleted:", error);
                    await signOut(auth);
                    setCurrentUser(null);
                    setUserKey(null);
                }
            } else {
                setCurrentUser(null);
                setUserKey(null);
            }
            if (seq === authSeqRef.current) {
                setLoading(false);
            }
        });

        return unsubscribe;
    }, []);

    const value: AuthContextType = {
        currentUser,
        userKey,
        signup,
        login,
        logout,
        loginWithGoogle,
        sendEmailVerification
    };

    return (
        <AuthContext.Provider value={value}>
            {loading ? (
                <div className="min-h-screen bg-[#141414] flex items-center justify-center">
                    <div className="text-[#ede8dd] text-sm tracking-[0.24em] uppercase font-semibold animate-pulse">Initializing Security Protocols...</div>
                </div>
            ) : (
                children
            )}
        </AuthContext.Provider>
    );
}
