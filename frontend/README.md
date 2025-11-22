# SIXT SmartGuard Frontend

This React (Vite) app provides the SIXT SmartGuard chat intake experience with Gemini and displays rental recommendations.

## Getting started

```bash
cd backend
npm install
npm run dev
```

In a separate terminal:

```bash
cd frontend
npm install
npm run dev
```

The frontend runs on http://localhost:5173 and expects the backend at http://localhost:3000.

## How it works
- Chat with the SmartGuard assistant. Gemini asks the missing intake questions and fills the intake object.
- Once enough information is gathered, recommendations are requested from the backend and shown.
- Use the car control buttons to blink, lock, or unlock the SIXT car via the backend API.
