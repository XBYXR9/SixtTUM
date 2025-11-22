import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataDir = path.resolve(__dirname, '../../data');
const storePath = path.join(dataDir, 'users.json');

function ensureStore() {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  if (!fs.existsSync(storePath)) {
    fs.writeFileSync(storePath, JSON.stringify({}, null, 2));
  }
}

function readStore() {
  ensureStore();
  const raw = fs.readFileSync(storePath, 'utf-8');
  return raw ? JSON.parse(raw) : {};
}

function writeStore(users) {
  ensureStore();
  fs.writeFileSync(storePath, JSON.stringify(users, null, 2));
}

export function upsertUser(user) {
  const users = readStore();
  const existing = users[user.uid] || {};

  const merged = {
    ...existing,
    ...user,
    createdAt: existing.createdAt || user.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  users[user.uid] = merged;
  writeStore(users);
  return merged;
}

export function getUser(uid) {
  const users = readStore();
  return users[uid];
}

export function getAllUsers() {
  return readStore();
}
