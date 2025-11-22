import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { getAuthProfile, loginUser, signupUser } from '../api/backendApi';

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
    const savedToken = localStorage.getItem('authToken');
    const savedUser = localStorage.getItem('authUser');

    if (savedToken && savedUser) {
      try {
        setToken(savedToken);
        setUser(JSON.parse(savedUser));
      } catch (error) {
        console.warn('Could not restore auth session', error);
        localStorage.removeItem('authToken');
        localStorage.removeItem('authUser');
      }
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    const refreshProfile = async () => {
      if (!token) return;
      try {
        const profile = await getAuthProfile(token);
        if (profile?.user) {
          setUser(profile.user);
          localStorage.setItem('authUser', JSON.stringify(profile.user));
        }
      } catch (error) {
        console.warn('Unable to sync user profile', error);
      }
    };

    refreshProfile();
  }, [token]);

  const persistSession = (authToken: string, authUser: AuthUser) => {
    setToken(authToken);
    setUser(authUser);
    localStorage.setItem('authToken', authToken);
    localStorage.setItem('authUser', JSON.stringify(authUser));
  };

  const login = async (email: string, password: string) => {
    const response = await loginUser(email, password);
    if (!response?.token || !response?.user) {
      throw new Error('Login failed. Please try again.');
    }
    persistSession(response.token, response.user);
  };

  const signup = async (email: string, password: string) => {
    const response = await signupUser(email, password);
    if (!response?.token || !response?.user) {
      throw new Error('Account creation failed. Please try again.');
    }
    persistSession(response.token, response.user);
  };

  const logout = () => {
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
