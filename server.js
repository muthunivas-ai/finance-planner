/**
 * WealthWise — AI Proxy Server (Gemini)
 *
 * Sits between the browser and Google's Gemini API.
 * The API key never leaves this process — the browser
 * only ever talks to http://localhost:3001/api/chat.
 *
 * Start:  npm start
 * Requires Node.js 18+
 */

require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const https   = require('https');
const path    = require('path');

const app  = express();
const port = process.env.PORT || 3001;

// ─── Validate env ────────────────────────────────────────────────────────────
if (!process.env.GEMINI_API_KEY) {
  console.error('\n❌  GEMINI_API_KEY is missing.');
  console.error('   Copy .env.example → .env and add your key.\n');
  process.exit(1);
}

const GEMINI_KEY   = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = 'gemini-1.5-flash';
const GEMINI_URL   = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_KEY}`;

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(cors({ origin: '*', methods: ['GET', 'POST', 'OPTIONS'] }));
app.use(express.json({ limit: '32kb' }));

// ─── Serve the frontend from the parent directory ────────────────────────────
app.use(express.static(path.join(__dirname, '..')));

// ─── Health check ─────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', model: GEMINI_MODEL });
});

// ─── Chat endpoint ────────────────────────────────────────────────────────────
app.post('/api/chat', async (req, res) => {
  const { system, messages } = req.body;

  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'messages array is required' });
  }

  // Map WealthWise { role, content } → Gemini { role, parts:[{text}] }
  // Gemini uses "model" instead of "assistant"
  const contents = messages.map(m => ({
    role:  m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }]
  }));

  const body = JSON.stringify({
    system_instruction: {
      parts: [{ text: system || 'You are WealthBot, an expert Indian personal finance advisor.' }]
    },
    contents,
    generationConfig: {
      maxOutputTokens: 800,
      temperature: 0.7
    }
  });

  try {
    const reply = await callGemini(body);
    res.json({ reply });
  } catch (err) {
    console.error('Gemini API error:', err.message);
    res.status(502).json({ error: err.message });
  }
});

// ─── Helper: call Gemini over native HTTPS (no extra dependencies) ────────────
function callGemini(body) {
  return new Promise((resolve, reject) => {
    const url    = new URL(GEMINI_URL);
    const opts   = {
      hostname: url.hostname,
      path:     url.pathname + url.search,
      method:   'POST',
      headers:  { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
    };

    const req = https.request(opts, geminiRes => {
      let data = '';
      geminiRes.on('data', chunk => data += chunk);
      geminiRes.on('end', () => {
        try {
          const json = JSON.parse(data);
          if (geminiRes.statusCode !== 200) {
            return reject(new Error(json?.error?.message || `HTTP ${geminiRes.statusCode}`));
          }
          const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (!text) return reject(new Error('Empty response from Gemini'));
          resolve(text);
        } catch (e) {
          reject(new Error('Failed to parse Gemini response'));
        }
      });
    });

    req.on('error', err => reject(err));
    req.write(body);
    req.end();
  });
}

// ─── Start ────────────────────────────────────────────────────────────────────
app.listen(port, () => {
  console.log(`\n✅  WealthWise proxy running  →  http://localhost:${port}`);
  console.log(`   Open the app              →  http://localhost:${port}/wealthwise.html`);
  console.log(`   Chat API                  →  POST http://localhost:${port}/api/chat`);
  console.log(`   Model                     →  ${GEMINI_MODEL}\n`);
});
