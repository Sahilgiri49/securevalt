import React, { createContext, useContext, useEffect, useState } from 'react';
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

    function signup(email: string, password: string) {
        return createUserWithEmailAndPassword(auth, email, password);
    }

    function login(email: string, password: string) {
        return signInWithEmailAndPassword(auth, email, password);
    }

    async function logout() {
        setUserKey(null);
        return signOut(auth);
    }

    function loginWithGoogle() {
        const provider = new GoogleAuthProvider();
        provider.setCustomParameters({
            prompt: 'select_account'
        });
        return signInWithPopup(auth, provider);
    }

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (user) {
                try {
                    // Force a network check to ensure the token isn't just cached locally 
                    // from a user that was already deleted on the server backend.
                    await user.reload();
                    const activeUser = auth.currentUser;
                    setCurrentUser(activeUser);
                    if (activeUser) {
                        const key = await deriveUserVaultKey(activeUser.uid);
                        setUserKey(key);
                    } else {
                        setUserKey(null);
                    }
                } catch (error) {
                    console.error("User validation failed, likely deleted:", error);
                    await signOut(auth);
                    setCurrentUser(null);
                    setUserKey(null);
                }
            } else {
                setCurrentUser(null);
                setUserKey(null);
            }
            setLoading(false);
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
                <div className="min-h-screen bg-slate-950 flex items-center justify-center">
                    <div className="text-blue-500 text-xl font-mono animate-pulse">Initializing Security Protocols...</div>
                </div>
            ) : (
                children
            )}
        </AuthContext.Provider>
    );
}
