# WealthWise — Setup Guide

## Architecture

```
Browser (wealthwise.html)
        │
        │  POST /api/chat  { system, messages }
        ▼
Local Proxy  (server/server.js)   ← Gemini API key lives here only
        │
        │  GEMINI_API_KEY from .env — never sent to the browser
        ▼
Google Gemini 1.5 Flash API
        │
        ▼
{ reply: "..." }  ← only the text reply goes back to the browser
```

---

## Quick Start (3 commands)

### Prerequisites
- [Node.js 18+](https://nodejs.org)

### Step 1 — Install dependencies
```bash
cd server
npm install
```

### Step 2 — Add your Gemini API key
```bash
cp .env.example .env
```
Open `server/.env` and replace the placeholder:
```
GEMINI_API_KEY=AIzaSyDHAHYcw6UMYLNDVCBj0e-gpusmaVCVuCo
```
Get a free key at: https://aistudio.google.com/app/apikey

### Step 3 — Start the proxy
```bash
npm start
```

Expected output:
```
✅  WealthWise proxy running  →  http://localhost:3001
   Open the app              →  http://localhost:3001/wealthwise.html
   Chat API                  →  POST http://localhost:3001/api/chat
   Model                     →  gemini-1.5-flash
```

### Step 4 — Open the app
Go to **http://localhost:3001/wealthwise.html**

Click 💬 — WealthBot is live, no key entry needed in the browser.

---

## File Structure

```
wealthwise.html        ← Frontend (serve via the Node server, not file://)
README.md              ← This file
server/
  server.js            ← Express proxy — holds and uses GEMINI_API_KEY
  package.json         ← 3 dependencies: express, cors, dotenv
  .env.example         ← Template — copy to .env and fill in your key
  .env                 ← Your secret key (git-ignored, never committed)
  .gitignore
```

---

## Troubleshooting

| Problem | Fix |
|---|---|
| "Cannot reach the proxy server" | Run `npm start` inside `server/` first |
| "GEMINI_API_KEY is missing" | Create `server/.env` from `.env.example` and add your key |
| Port 3001 already in use | Set `PORT=3002` in `.env` and update `PROXY_URL` in `wealthwise.html` |
| Open via `file://` gives CORS error | Use `http://localhost:3001/wealthwise.html` instead |

---

## Security notes
- `server/.env` is in `.gitignore` and will never be committed
- The browser only ever receives the AI text reply — the key stays on the server
- For cloud deployment (Render, Railway, Fly.io): set `GEMINI_API_KEY` as a
  platform environment variable and remove `.env` entirely
