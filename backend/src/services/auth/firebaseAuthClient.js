import axios from 'axios';

const apiKey = import.meta.env.FIREBASE_API_KEY || process.env.VITE_FIREBASE_API_KEY;

if (!apiKey) {
  throw new Error(
    'Firebase API key missing. Set FIREBASE_API_KEY in the backend environment (you can reuse your VITE_FIREBASE_API_KEY value).'
  );
}

const client = axios.create({
  baseURL: 'https://identitytoolkit.googleapis.com/v1',
  params: { key: apiKey },
});

export async function signUpWithEmail(email, password) {
  const { data } = await client.post('/accounts:signUp', {
    email,
    password,
    returnSecureToken: true,
  });
  return data;
}

export async function signInWithEmail(email, password) {
  const { data } = await client.post('/accounts:signInWithPassword', {
    email,
    password,
    returnSecureToken: true,
  });
  return data;
}

export async function lookupUser(idToken) {
  const { data } = await client.post('/accounts:lookup', { idToken });
  return data?.users?.[0];
}
