import axios from 'axios';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const apiKey = process.env.FIREBASE_API_KEY || process.env.VITE_FIREBASE_API_KEY;
const useLocalAuth = !apiKey || apiKey.includes('your_firebase');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataDir = path.resolve(__dirname, '../../data');
const localAuthStorePath = path.join(dataDir, 'localAuth.json');

function ensureLocalStore() {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  if (!fs.existsSync(localAuthStorePath)) {
    fs.writeFileSync(localAuthStorePath, JSON.stringify({}, null, 2));
  }
}

function readLocalUsers() {
  ensureLocalStore();
  const raw = fs.readFileSync(localAuthStorePath, 'utf-8');
  return raw ? JSON.parse(raw) : {};
}

function writeLocalUsers(users) {
  ensureLocalStore();
  fs.writeFileSync(localAuthStorePath, JSON.stringify(users, null, 2));
}

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

function encodeToken(uid) {
  return Buffer.from(`local|${uid}`).toString('base64url');
}

function decodeToken(idToken) {
  try {
    const decoded = Buffer.from(idToken, 'base64url').toString('utf-8');
    if (decoded.startsWith('local|')) {
      return decoded.replace('local|', '');
    }
    return null;
  } catch (error) {
    return null;
  }
}

async function localSignUpWithEmail(email, password) {
  const users = readLocalUsers();
  const existing = Object.values(users).find((user) => user.email === email);
  if (existing) {
    throw new Error('Email already exists. Please use a different email address.');
  }

  const uid = `local-${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  const record = {
    uid,
    email,
    passwordHash: hashPassword(password),
    emailVerified: true,
    createdAt: now,
    lastLoginAt: now,
  };

  users[uid] = record;
  writeLocalUsers(users);

  return {
    idToken: encodeToken(uid),
    refreshToken: encodeToken(uid),
    expiresIn: '3600',
    localId: uid,
  };
}

async function localSignInWithEmail(email, password) {
  const users = readLocalUsers();
  const user = Object.values(users).find((entry) => entry.email === email);
  if (!user || user.passwordHash !== hashPassword(password)) {
    throw new Error('Invalid email or password.');
  }

  users[user.uid] = { ...user, lastLoginAt: new Date().toISOString() };
  writeLocalUsers(users);

  return {
    idToken: encodeToken(user.uid),
    refreshToken: encodeToken(user.uid),
    expiresIn: '3600',
    localId: user.uid,
  };
}

async function localLookupUser(idToken) {
  const uid = decodeToken(idToken);
  if (!uid) return null;

  const users = readLocalUsers();
  return users[uid] || null;
}

const client = useLocalAuth
  ? null
  : axios.create({
      baseURL: 'https://identitytoolkit.googleapis.com/v1',
      params: { key: apiKey },
    });

export async function signUpWithEmail(email, password) {
  if (useLocalAuth) {
    return localSignUpWithEmail(email, password);
  }

  const { data } = await client.post('/accounts:signUp', {
    email,
    password,
    returnSecureToken: true,
  });
  return data;
}

export async function signInWithEmail(email, password) {
  if (useLocalAuth) {
    return localSignInWithEmail(email, password);
  }

  const { data } = await client.post('/accounts:signInWithPassword', {
    email,
    password,
    returnSecureToken: true,
  });
  return data;
}

export async function lookupUser(idToken) {
  if (useLocalAuth) {
    return localLookupUser(idToken);
  }

  const { data } = await client.post('/accounts:lookup', { idToken });
  return data?.users?.[0];
}
