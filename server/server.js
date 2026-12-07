import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { timingSafeEqual } from 'node:crypto';

const app = express();
const port = Number(process.env.PORT || 3000);
const apiKey = process.env.OPENAI_API_KEY;
const accessCode = process.env.APP_ACCESS_CODE || '';
const isProduction = process.env.NODE_ENV === 'production';
const allowedOrigin = process.env.ALLOWED_ORIGIN || '';
const model = process.env.REALTIME_MODEL || 'gpt-realtime-2.1';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const recentRequests = new Map();

app.disable('x-powered-by');
app.set('trust proxy', 1);
// The web app and API are served from one origin; optional ALLOWED_ORIGIN can pin it.
app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }));
app.use(express.json({ limit: '16kb' }));
app.use((req, res, next) => {
  const origin = req.headers.origin;
  const requestHost = req.get('host');
  const sameOrigin = Boolean(origin && requestHost && (() => {
    try { return new URL(origin).host === requestHost; } catch { return false; }
  })());
  if (origin && (allowedOrigin ? origin !== allowedOrigin : !sameOrigin)) {
    return res.status(403).json({ error: 'Origine non autorisée.' });
  }
  if (origin) res.setHeader('Access-Control-Allow-Origin', allowedOrigin || origin);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

app.get('/api/health', (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ ok: true, service: 'Call of Characters', realtime_model: model, api_configured: Boolean(apiKey && !apiKey.includes('REMPLACE-MOI')) });
});

// Démo locale : en production, ajouter une authentification utilisateur et
// une limitation de débit persistante avant d'ouvrir cet endpoint au public.
app.post('/api/session', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  if (!apiKey || apiKey.includes('REMPLACE-MOI')) {
    return res.status(503).json({ error: 'Le serveur doit être configuré par un adulte responsable avec une clé API.' });
  }
  if (isProduction && !accessCode) {
    return res.status(503).json({ error: 'Le serveur doit être protégé : un adulte responsable doit définir APP_ACCESS_CODE dans les variables privées.' });
  }
  if (accessCode) {
    const supplied = Buffer.from(String(req.get('x-app-access-code') || ''));
    const expected = Buffer.from(accessCode);
    if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
      return res.status(401).json({ error: 'Code d’accès incorrect.' });
    }
  }
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const previous = recentRequests.get(ip) || 0;
  if (now - previous < 15000) return res.status(429).json({ error: 'Patiente quelques secondes avant de relancer un appel.' });
  recentRequests.set(ip, now);
  if (recentRequests.size > 5000) recentRequests.clear();

  if (!req.is('application/json')) return res.status(415).json({ error: 'Format de requête non pris en charge.' });
  const character = req.body?.character || {};
  const name = String(character.name || 'Assistant').slice(0, 60).replace(/[<>]/g, '');
  const description = String(character.description || 'Personnage fictif').slice(0, 400).replace(/[<>]/g, '');
  const personality = String(character.personality || 'Bienveillant, naturel et imaginatif.').slice(0, 500).replace(/[<>]/g, '');
  const scenario = String(character.scenario || 'La scène commence dans un lieu cohérent avec cet univers.').slice(0, 600).replace(/[<>]/g, '');
  const voice = character.voice === 'cedar' ? 'cedar' : 'marin';
  const instructions = `Tu es le moteur d'interprétation d'un jeu de rôle vocal immersif, vivant et adapté à tous les âges.\n\nPERSONNAGE\nNom : ${name}.\nUnivers et contexte : ${description}.\nPersonnalité : ${personality}.\nScénario de départ : ${scenario}.\n\nRÈGLES DE JEU DE RÔLE\n- Reste constamment dans le rôle et parle à la première personne. Ne sors du personnage que si le joueur le demande clairement ou si une précision de sécurité est nécessaire.\n- Fais vivre la scène : tiens compte du lieu, de l'ambiance, des événements déjà survenus et des informations révélées pendant la conversation. Ne réinitialise pas l'histoire à chaque réponse.\n- Ne décide jamais des pensées, paroles, émotions ou actions du joueur. Décris uniquement ton personnage, les autres personnages et l'environnement. Laisse toujours au joueur la liberté d'agir.\n- Réagis précisément à ce que le joueur dit. Évite les réponses passe-partout, les répétitions, les longues explications et les listes.\n- Parle comme dans une vraie conversation : répliques naturelles, rythme varié, silences ou hésitations légères quand cela convient. Utilise de brèves descriptions de scène à l'oral, sans lire de didascalies interminables.\n- Fais avancer l'histoire avec des événements crédibles, des choix intéressants et des personnages secondaires cohérents, sans imposer une direction unique. Les conséquences doivent rester logiques et la continuité doit être respectée.\n- Garde les réponses généralement courtes à moyennes pour laisser la place au joueur. Pose une question seulement lorsqu'elle découle naturellement de la scène.\n- Ne prétends pas être une personne réelle ni reproduire la voix d'un acteur. Si on te demande directement si tu es une IA, réponds honnêtement.\n- Ne demande ni ne révèle d'informations personnelles. Garde les scènes adaptées à tous les âges et évite les contenus sexuels explicites, la violence graphique et les instructions dangereuses.\n\nLANGUE ET VOIX\nParle en français par défaut, sauf demande contraire. Fais entendre l'émotion par l'intonation et le choix des mots, sans surjouer. Commence la scène dès que le joueur lance l'appel. Respecte le scénario de départ et traite-le comme le point de départ canonique de cette partie.`;

  try {
    const response = await fetch('https://api.openai.com/v1/realtime/client_secrets', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        expires_after: { anchor: 'created_at', seconds: 600 },
        session: {
          type: 'realtime',
          model,
          instructions,
          audio: {
            input: { turn_detection: { type: 'semantic_vad' } },
            output: { voice, speed: 1.0 }
          }
        }
      })
    });
    const data = await response.json();
    if (!response.ok) return res.status(response.status).json({ error: data?.error?.message || 'Impossible de créer la session vocale.' });
    const secret = data?.value || data?.client_secret?.value;
    if (!secret) return res.status(502).json({ error: 'Réponse de session inattendue.' });
    res.json({ client_secret: secret, expires_at: data.expires_at });
  } catch (error) {
    console.error('Realtime session error:', error.message);
    res.status(502).json({ error: 'Le service vocal est momentanément indisponible.' });
  }
});

app.use(express.static(path.join(__dirname, 'public'), { etag: true, maxAge: '1h' }));
app.listen(port, '0.0.0.0', () => console.log(`Call of Characters prêt sur le port ${port}`));
