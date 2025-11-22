import crypto from 'crypto';
import { lookupUser, signInWithEmail, signUpWithEmail } from './localAuthClient.js';
import { getUser, upsertUser } from './userStore.js';

function normalizeUser(authUser) {
  if (!authUser) return null;
  return {
    uid: authUser.uid,
    email: authUser.email,
    emailVerified: Boolean(authUser.emailVerified),
    displayName: authUser.displayName || null,
    phoneNumber: authUser.phoneNumber || null,
    photoUrl: authUser.photoUrl || null,
    createdAt: authUser.createdAt || new Date().toISOString(),
    lastLoginAt: authUser.lastLoginAt || new Date().toISOString(),
  };
}

export async function signupWithEmailPassword(email, password) {
  const authResponse = await signUpWithEmail(email, password);
  const normalized =
    normalizeUser(authResponse.user) ||
    ({
      uid: authResponse.user?.uid || crypto.randomUUID(),
      email,
      createdAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString(),
    } as const);

  const stored = upsertUser(normalized);

  return {
    token: authResponse.idToken,
    refreshToken: authResponse.refreshToken,
    expiresIn: authResponse.expiresIn,
    user: stored,
  };
}

export async function loginWithEmailPassword(email, password) {
  const authResponse = await signInWithEmail(email, password);
  const normalized =
    normalizeUser(authResponse.user) ||
    ({
      uid: authResponse.user?.uid || crypto.randomUUID(),
      email,
      lastLoginAt: new Date().toISOString(),
    } as const);

  const existing = getUser(normalized.uid);
  const stored = upsertUser({
    ...normalized,
    createdAt: existing?.createdAt || normalized.createdAt,
    lastLoginAt: new Date().toISOString(),
  });

  return {
    token: authResponse.idToken,
    refreshToken: authResponse.refreshToken,
    expiresIn: authResponse.expiresIn,
    user: stored,
  };
}

export async function getProfileFromToken(token) {
  const authUser = await lookupUser(token);
  if (!authUser) {
    return null;
  }

  const normalized = normalizeUser(authUser);
  return upsertUser(normalized);
}
