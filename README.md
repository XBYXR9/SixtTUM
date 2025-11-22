# SixtTUM

## Environment setup

Copy `.env.example` to `.env` and populate it with your SIXT and Gemini API credentials. Authentication now runs entirely on a local JSON store (no external auth providers needed), so you can sign up and log in without any third-party services configured. User records are written to JSON files under `backend/data/`, which stay on your machine and are ignored by git.

```
cp .env.example .env
# then fill in the values
```
