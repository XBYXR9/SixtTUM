import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { auth } from '../firebase';

type AuthUser = {
  uid: string;
  email: string;
  emailVerified?: boolean;
  displayName?: string | null;
  photoUrl?: string | null;
  lastLoginAt?: string;
  createdAt?: string;
};

type AuthContextValue = {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const idToken = await firebaseUser.getIdToken();
        setToken(idToken);
        const normalized: AuthUser = {
          uid: firebaseUser.uid,
          email: firebaseUser.email || '',
          emailVerified: firebaseUser.emailVerified,
          displayName: firebaseUser.displayName,
          photoUrl: firebaseUser.photoURL,
        };
        setUser(normalized);
        localStorage.setItem('authToken', idToken);
        localStorage.setItem('authUser', JSON.stringify(normalized));
      } else {
        setUser(null);
        setToken(null);
        localStorage.removeItem('authToken');
        localStorage.removeItem('authUser');
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const login = async (email: string, password: string) => {
    const credential = await signInWithEmailAndPassword(auth, email, password);
    const idToken = await credential.user.getIdToken();
    const authUser: AuthUser = {
      uid: credential.user.uid,
      email: credential.user.email || email,
      emailVerified: credential.user.emailVerified,
      displayName: credential.user.displayName,
      photoUrl: credential.user.photoURL,
    };
    setToken(idToken);
    setUser(authUser);
    localStorage.setItem('authToken', idToken);
    localStorage.setItem('authUser', JSON.stringify(authUser));
  };

  const signup = async (email: string, password: string) => {
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    const idToken = await credential.user.getIdToken();
    const authUser: AuthUser = {
      uid: credential.user.uid,
      email: credential.user.email || email,
      emailVerified: credential.user.emailVerified,
      displayName: credential.user.displayName,
      photoUrl: credential.user.photoURL,
    };
    setToken(idToken);
    setUser(authUser);
    localStorage.setItem('authToken', idToken);
    localStorage.setItem('authUser', JSON.stringify(authUser));
  };

  const logout = () => {
    signOut(auth);
    setUser(null);
    setToken(null);
    localStorage.removeItem('authToken');
    localStorage.removeItem('authUser');
  };

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      login,
      signup,
      logout,
    }),
    [user, token, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
