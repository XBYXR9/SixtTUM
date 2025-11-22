import axios from 'axios';

const apiKey = process.env.FIREBASE_API_KEY;

if (!apiKey) {
  console.warn('FIREBASE_API_KEY is not set. Firebase email/password auth will fail.');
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
