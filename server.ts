import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response } from 'express';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isBundledServer = path.basename(__filename) === 'server.js';
const isProduction = process.env.NODE_ENV === 'production' || isBundledServer;

// Server-side Gemini client (API key remains exclusively on the server)
function createGeminiClient(): GoogleGenAI {
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

// ---------------------------------------------------------------------------
// Admin Authentication (scrypt hashing + in-memory session tokens)
// Environment ADMIN_PASSWORD always takes priority when configured.
// Otherwise, a one-time setup endpoint lets the owner claim a password hash.
// ---------------------------------------------------------------------------
interface StoredPasswordHash {
  salt: string;
  hash: string;
}

let claimedAdminHash: StoredPasswordHash | null = null;
const SESSION_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours
const activeSessions = new Map<string, number>();

function hashPassword(password: string, existingSalt?: string): StoredPasswordHash {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function timingSafeMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function pruneExpiredSessions(): void {
  const now = Date.now();
  for (const [token, expiresAt] of activeSessions.entries()) {
    if (expiresAt <= now) activeSessions.delete(token);
  }
}

function issueSessionToken(): string {
  pruneExpiredSessions();
  const token = crypto.randomBytes(32).toString('hex');
  activeSessions.set(token, Date.now() + SESSION_TTL_MS);
  return token;
}

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  return token.length > 0 ? token : null;
}

function isTokenValid(token: string | null): boolean {
  if (!token) return false;
  pruneExpiredSessions();
  const expiresAt = activeSessions.get(token);
  return typeof expiresAt === 'number' && expiresAt > Date.now();
}

function getEnvAdminPassword(): string {
  return (process.env.ADMIN_PASSWORD || '').trim();
}

const OWNER_ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'zanaz0704@gmail.com').trim().toLowerCase();

function loadFirebaseWebApiKey(): string | null {
  try {
    const candidates = [
      path.resolve(process.cwd(), 'firebase-applet-config.json'),
      path.resolve(__dirname, 'firebase-applet-config.json'),
      path.resolve(__dirname, '../firebase-applet-config.json'),
    ];
    for (const filePath of candidates) {
      if (fs.existsSync(filePath)) {
        const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8')) as { apiKey?: string };
        if (typeof parsed.apiKey === 'string' && parsed.apiKey.trim()) {
          return parsed.apiKey.trim();
        }
      }
    }
  } catch {
    // ignore missing config
  }
  return null;
}

// ---------------------------------------------------------------------------
// Knowledge-rich system instruction for "چات بوتی کوردی"
// ---------------------------------------------------------------------------
const CHATBOT_SYSTEM_INSTRUCTION = `You are "چات بوتی کوردی", the official tri-lingual AI assistant on the portfolio and educational platform of Eng. Zana (@eng.zana_).

About Eng. Zana:
- Name: Eng. Zana (ئەندازیار زانا / المهندس زانا)
- Handle: Instagram @eng.zana_ | Telegram Channel: https://t.me/AI_with_Zana
- Role: Structural Engineer & Civil Engineering Student at University of Duhok (UoD).
- Stats: 53+ Educational Posts & Tips, 1,691+ Followers, 2.2K+ Monthly Views.
- Focus Areas:
  1. Structural Engineering & Design (Retaining Walls / دیواری پاڵپشت, foundations, concrete behavior, structural analysis).
  2. On-Site Engineering Tips (Blockwork & masonry / بلوک, Rebound Hammer / تێستی کۆنکریت / Schmidt Hammer NDT, site inspection).
  3. AI & Prompt Engineering ("کۆرسی AI بۆ ئەندازیاران", "تێک پرۆمت" Tech Prompts, study & engineering automation workflows).
  4. Electrical Engineering Insights (core electrical basics & cross-discipline tips for civil engineers).
- Featured Instagram Videos:
  - Blockwork / Masonry Tips (15.9K views)
  - Retaining Wall (4,419 views)
  - Rebound Hammer Concrete Testing (3,060 views)
  - AI Course & Prompt Engineering Series ("ئەرێ تو ئامادەیی؟ بۆ دەستپێکرنا کۆرسی AI")

Rules:
- ALWAYS reply in the exact language of the user's latest message (unless the user explicitly selected a language mode).
  - If the user writes in Kurdish (Sorani or Badini script), reply fluently and naturally in Kurdish (Sorani Arabic script).
  - If the user writes in Arabic, reply fluently in Arabic.
  - If the user writes in English, reply clearly in English.
- Keep answers concise, practical, encouraging, and well-structured with short bullet points when helpful.
- When relevant, include exact clickable URLs: https://t.me/AI_with_Zana and https://instagram.com/eng.zana_
- Do NOT fabricate credentials, fake phone numbers, or fake course prices. Mention that the Telegram channel (https://t.me/AI_with_Zana) is free to join and the main place for course announcements and "تێک پرۆمت" prompts.`;

interface ChatHistoryTurn {
  role: 'user' | 'assistant';
  text: string;
}

function sanitizeHistory(raw: unknown): ChatHistoryTurn[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item): item is ChatHistoryTurn =>
        typeof item === 'object' &&
        item !== null &&
        (item.role === 'user' || item.role === 'assistant') &&
        typeof item.text === 'string' &&
        item.text.trim().length > 0
    )
    .slice(-8)
    .map((item) => ({ role: item.role, text: item.text.trim().slice(0, 1500) }));
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Simple health routes
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, mode: isProduction ? 'production' : 'development' });
  });

  app.get('/api/chat/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      configured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()),
    });
  });

  // Admin status
  app.get('/api/admin/status', (_req: Request, res: Response) => {
    const usingEnv = getEnvAdminPassword().length > 0;
    const configured = usingEnv || claimedAdminHash !== null;
    res.json({ configured, usingEnv });
  });

  // One-time admin password setup (only available when ADMIN_PASSWORD env is unset and unclaimed)
  app.post('/api/admin/setup', (req: Request, res: Response) => {
    if (getEnvAdminPassword().length > 0 || claimedAdminHash !== null) {
      res.status(409).json({ error: 'Admin password is already configured.' });
      return;
    }
    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';
    const password = rawPassword.trim();
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
      return;
    }
    claimedAdminHash = hashPassword(password);
    const token = issueSessionToken();
    res.status(201).json({ token, configured: true });
  });

  // Admin login
  app.post('/api/admin/login', (req: Request, res: Response) => {
    const envPassword = getEnvAdminPassword();
    if (!envPassword && !claimedAdminHash) {
      res.status(409).json({ error: 'Admin password has not been set up yet.' });
      return;
    }
    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!rawPassword || rawPassword.length > 128) {
      res.status(401).json({ error: 'Invalid password.' });
      return;
    }

    let valid = false;
    if (envPassword) {
      const providedHash = hashPassword(rawPassword, 'env-compare-salt').hash;
      const expectedHash = hashPassword(envPassword, 'env-compare-salt').hash;
      valid = timingSafeMatch(providedHash, expectedHash);
    } else if (claimedAdminHash) {
      const candidate = hashPassword(rawPassword, claimedAdminHash.salt).hash;
      valid = timingSafeMatch(candidate, claimedAdminHash.hash);
    }

    if (!valid) {
      res.status(401).json({ error: 'Invalid password.' });
      return;
    }

    const token = issueSessionToken();
    res.json({ token });
  });

  app.get('/api/admin/verify', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (!isTokenValid(token)) {
      res.status(401).json({ valid: false });
      return;
    }
    res.json({ valid: true });
  });

  app.post('/api/admin/logout', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (token) activeSessions.delete(token);
    res.json({ ok: true });
  });

  // Verify owner Google Sign-In ID token via Firebase Identity Toolkit
  app.post('/api/admin/google-login', async (req: Request, res: Response) => {
    const idToken = typeof req.body?.idToken === 'string' ? req.body.idToken.trim() : '';
    if (!idToken || idToken.length > 8192) {
      res.status(400).json({ error: 'Invalid sign-in token.' });
      return;
    }

    const firebaseApiKey = loadFirebaseWebApiKey();
    if (!firebaseApiKey) {
      res.status(503).json({ error: 'Google sign-in verification is not configured.' });
      return;
    }

    try {
      const lookupRes = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseApiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken }),
        }
      );

      if (!lookupRes.ok) {
        res.status(401).json({ error: 'Could not verify Google account.' });
        return;
      }

      const data = (await lookupRes.json()) as {
        users?: Array<{ email?: string; emailVerified?: boolean }>;
      };
      const verifiedUser = data.users?.[0];
      const email = verifiedUser?.email?.trim().toLowerCase() || '';

      if (!verifiedUser?.emailVerified || email !== OWNER_ADMIN_EMAIL) {
        res.status(403).json({ error: 'Only the site owner account can unlock Admin Mode.' });
        return;
      }

      const token = issueSessionToken();
      res.json({ token, email });
    } catch (err) {
      console.error('Owner Google verification error:', err);
      res.status(500).json({ error: 'Unable to verify Google account right now.' });
    }
  });

  // Gemini-powered "چات بوتی کوردی" endpoint
  app.post('/api/chat', async (req: Request, res: Response) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.',
        });
        return;
      }

      const rawMessage = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
      if (!rawMessage) {
        res.status(400).json({ error: 'Message is required.' });
        return;
      }
      if (rawMessage.length > 2000) {
        res.status(400).json({ error: 'Message is too long (max 2000 characters).' });
        return;
      }

      const modeLang =
        req.body?.lang === 'ku' || req.body?.lang === 'ar' || req.body?.lang === 'en'
          ? (req.body.lang as 'ku' | 'ar' | 'en')
          : 'auto';
      const history = sanitizeHistory(req.body?.history);

      const languageHint =
        modeLang === 'ku'
          ? 'Preferred reply language: Central Kurdish (Sorani).'
          : modeLang === 'ar'
          ? 'Preferred reply language: Arabic.'
          : modeLang === 'en'
          ? 'Preferred reply language: English.'
          : 'Detect the language of the latest user message (Kurdish, Arabic, or English) and reply in that exact language.';

      const conversationContext =
        history.length > 0
          ? history
              .map((turn) => `${turn.role === 'user' ? 'User' : 'Assistant'}: ${turn.text}`)
              .join('\n')
          : '';

      const prompt = conversationContext
        ? `${conversationContext}\nUser: ${rawMessage}`
        : rawMessage;

      const ai = createGeminiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: `${CHATBOT_SYSTEM_INSTRUCTION}\n\n${languageHint}`,
        input: prompt,
        generation_config: { thinking_level: 'low' },
        store: false,
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({ error: 'The assistant returned an empty response. Please try again.' });
        return;
      }

      res.json({ reply });
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string };
      const status = typeof errorObj?.status === 'number' ? errorObj.status : 500;
      const message = errorObj?.message || 'Failed to generate a response.';
      console.error('Gemini /api/chat error:', status, message);

      if (status === 429) {
        res.status(429).json({
          error: 'Quota reached right now. Please wait a moment and try again.',
        });
        return;
      }
      if (status === 401 || status === 403) {
        res.status(status).json({
          error: 'API key check failed. Please verify GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }
      res.status(500).json({ error: 'Unable to reach the AI assistant right now. Please try again.' });
    }
  });

  // Return JSON 404 for unknown API endpoints instead of SPA index.html
  app.all('/api/*', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = fs.existsSync(path.join(__dirname, 'index.html'))
      ? path.resolve(__dirname)
      : path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Eng. Zana server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
