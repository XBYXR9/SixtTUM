import { lookupUser, signInWithEmail, signUpWithEmail } from './firebaseAuthClient.js';
import { getUser, upsertUser } from './userStore.js';

function normalizeFirebaseUser(firebaseUser) {
  if (!firebaseUser) return null;
  return {
    uid: firebaseUser.localId,
    email: firebaseUser.email,
    emailVerified: Boolean(firebaseUser.emailVerified),
    displayName: firebaseUser.displayName || null,
    phoneNumber: firebaseUser.phoneNumber || null,
    photoUrl: firebaseUser.photoUrl || null,
    createdAt: firebaseUser.createdAt
      ? new Date(Number(firebaseUser.createdAt)).toISOString()
      : new Date().toISOString(),
    lastLoginAt: firebaseUser.lastLoginAt
      ? new Date(Number(firebaseUser.lastLoginAt)).toISOString()
      : new Date().toISOString(),
  };
}

export async function signupWithEmailPassword(email, password) {
  const firebaseResponse = await signUpWithEmail(email, password);
  const firebaseUser = await lookupUser(firebaseResponse.idToken);
  const normalized = normalizeFirebaseUser(firebaseUser) || {
    uid: firebaseResponse.localId,
    email,
    createdAt: new Date().toISOString(),
    lastLoginAt: new Date().toISOString(),
  };

  const stored = upsertUser(normalized);

  return {
    token: firebaseResponse.idToken,
    refreshToken: firebaseResponse.refreshToken,
    expiresIn: firebaseResponse.expiresIn,
    user: stored,
  };
}

export async function loginWithEmailPassword(email, password) {
  const firebaseResponse = await signInWithEmail(email, password);
  const firebaseUser = await lookupUser(firebaseResponse.idToken);
  const normalized = normalizeFirebaseUser(firebaseUser) || {
    uid: firebaseResponse.localId,
    email,
    lastLoginAt: new Date().toISOString(),
  };

  const existing = getUser(normalized.uid);
  const stored = upsertUser({
    ...normalized,
    createdAt: existing?.createdAt || normalized.createdAt,
    lastLoginAt: new Date().toISOString(),
  });

  return {
    token: firebaseResponse.idToken,
    refreshToken: firebaseResponse.refreshToken,
    expiresIn: firebaseResponse.expiresIn,
    user: stored,
  };
}

export async function getProfileFromToken(token) {
  const firebaseUser = await lookupUser(token);
  if (!firebaseUser) {
    return null;
  }

  const normalized = normalizeFirebaseUser(firebaseUser);
  return upsertUser(normalized);
}
