# SixtTUM

## Environment setup

Copy `.env.example` to `.env` and populate it with your Firebase and SIXT API credentials. The backend reads `FIREBASE_API_KEY`, while the frontend expects the `VITE_` prefixed Firebase values. You can reuse the same Firebase Web API key for both. If you are only running the app locally and do not have Firebase credentials, the backend now falls back to a lightweight local auth store so you can still sign up and log in without a real API key.

```
cp .env.example .env
# then fill in the values
```
