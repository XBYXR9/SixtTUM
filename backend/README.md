# SIXT SmartGuard Backend

This backend proxies SmartGuard functionality to the official SIXT HackaTUM API and provides helper endpoints for the frontend.

## Environment variables
Create a `.env` file (or `.env.local`) in this directory based on `.env.example`.
The backend also falls back to a project-level `.env` in the repository root,
so you can keep a single environment file for both frontend and backend if you
prefer.

Required variables:
- `SIXT_BASE_URL`: Base URL for the SIXT HackaTUM API. Defaults to `https://hackatum25.sixt.io` if unset. All SIXT requests use
  this base URL via the shared Axios client in `src/clients/sixtClient.js`.
- `GEMINI_API_KEY`: API key for Google Gemini (used for AI hints).
  
Authentication is now handled entirely by the local JSON store in `src/services/auth/localAuthClient.js`, so no Firebase or
external identity provider setup is needed. User and credential files are stored under `backend/data/` and are kept out of
version control so everything stays local to your machine.

Example `.env`:
```
GEMINI_API_KEY=your_gemini_api_key_here
SIXT_BASE_URL=https://hackatum25.sixt.io
```

## Development
Install dependencies and start the server:
```
npm install
npm run dev
```
The server listens on port `3000` by default.
