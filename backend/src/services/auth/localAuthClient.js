import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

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

function sanitizeUser(user) {
  if (!user) return null;
  // Do not expose password hashes to consumers
  const { passwordHash, ...rest } = user;
  return rest;
}

export async function signUpWithEmail(email, password) {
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
    user: sanitizeUser(record),
  };
}

export async function signInWithEmail(email, password) {
  const users = readLocalUsers();
  const user = Object.values(users).find((entry) => entry.email === email);
  if (!user || user.passwordHash !== hashPassword(password)) {
    throw new Error('Invalid email or password.');
  }

  const updated = { ...user, lastLoginAt: new Date().toISOString() };
  users[user.uid] = updated;
  writeLocalUsers(users);

  return {
    idToken: encodeToken(user.uid),
    refreshToken: encodeToken(user.uid),
    expiresIn: '3600',
    user: sanitizeUser(updated),
  };
}

export async function lookupUser(idToken) {
  const uid = decodeToken(idToken);
  if (!uid) return null;

  const users = readLocalUsers();
  return sanitizeUser(users[uid]);
}
