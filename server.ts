import express from 'express';
import type { Request, Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MAX_VIDEO_BYTES = 24 * 1024 * 1024;
const INLINE_THRESHOLD_BYTES = 6 * 1024 * 1024;

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function buildCountingPrompt(
  sessionType: string,
  expectedFlock: number,
  language: string,
): string {
  const isMorningOut = sessionType === 'MORNING_OUT';
  const sessionLabel = isMorningOut
    ? 'MORNING EXIT (sheep leaving the pen/gate to go graze)'
    : 'EVENING RETURN (sheep coming back into the pen/gate)';
  const notesLang = language === 'sd' ? 'Sindhi (Arabic script)' : 'English';

  return [
    `You are an expert livestock counter analyzing a farm video for: ${sessionLabel}.`,
    expectedFlock > 0
      ? `Reference book flock size is around ${expectedFlock} sheep, but do NOT blindly output ${expectedFlock}—count strictly what you visually observe in the video.`
      : 'Count strictly the actual sheep/lambs you visually observe in the video.',
    'Track individual sheep carefully as they walk past the gate/camera or stand in frame so you do not double-count the same animal or skip small lambs walking close to ewes.',
    `Return JSON only. Write the "notes" summary concisely (1-2 short sentences) in ${notesLang}, explaining the count, lambs vs adults if visible, and any occlusion or lighting limitations.`,
  ].join('\n');
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function startServer(): Promise<void> {
  const app = express();

  app.use('/api', (req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  const SENSITIVE_KEY_REGEX = /(pin|hash|salt|token|secret|password)/i;
  function scrubSensitiveFields<T>(val: T): T {
    if (val === null || val === undefined) return val;
    if (Array.isArray(val)) {
      return val.map((v) => scrubSensitiveFields(v)) as unknown as T;
    }
    if (typeof val === 'object') {
      const clean: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
        if (SENSITIVE_KEY_REGEX.test(k)) continue;
        clean[k] = scrubSensitiveFields(v);
      }
      return clean as T;
    }
    return val;
  }

  app.post(
    '/api/send-webhook',
    express.json({ limit: '10mb' }),
    async (req: Request, res: Response) => {
      try {
        const { webhookUrl, payload } = req.body ?? {};
        if (!webhookUrl || typeof webhookUrl !== 'string') {
          res.status(400).json({ error: 'Valid webhookUrl is required.' });
          return;
        }
        const trimmed = webhookUrl.trim();
        if (!/^https?:\/\//i.test(trimmed)) {
          res.status(400).json({ error: 'Webhook URL must start with http:// or https://' });
          return;
        }

        const cleanPayload = scrubSensitiveFields(payload);
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 20000);

        const upstreamRes = await fetch(trimmed, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'User-Agent': 'FlockLedger-Webhook/1.0',
          },
          body: JSON.stringify(cleanPayload),
          signal: controller.signal,
        });
        clearTimeout(timeout);

        const resText = await upstreamRes.text().catch(() => '');
        if (!upstreamRes.ok) {
          res.status(502).json({
            error: `Webhook destination returned HTTP ${upstreamRes.status}`,
            status: upstreamRes.status,
            details: resText.slice(0, 500),
          });
          return;
        }

        res.json({
          ok: true,
          status: upstreamRes.status,
          message: 'Webhook delivered successfully.',
          details: resText.slice(0, 500),
        });
      } catch (err: unknown) {
        const errorMsg =
          err instanceof Error
            ? err.name === 'AbortError'
              ? 'Webhook request timed out after 20 seconds.'
              : err.message
            : 'Unknown webhook dispatch error';
        console.warn('Webhook proxy error:', errorMsg);
        res.status(502).json({ error: errorMsg });
      }
    },
  );

  app.post(
    '/api/count-flock-video',
    express.raw({
      type: ['video/*', 'application/octet-stream'],
      limit: '25mb',
    }),
    async (req: Request, res: Response) => {
      const ai = getAiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'GEMINI_API_KEY is not configured on the server. Please verify it in Settings > Secrets.',
        });
        return;
      }

      const rawBody = req.body;
      if (!Buffer.isBuffer(rawBody) || rawBody.length === 0) {
        res.status(400).json({ error: 'Empty or invalid video payload.' });
        return;
      }
      if (rawBody.length > MAX_VIDEO_BYTES) {
        res.status(413).json({
          error: 'Video exceeds 24 MB limit. Please record or trim a shorter clip.',
        });
        return;
      }

      const queryMime =
        typeof req.query.mimeType === 'string' && req.query.mimeType.startsWith('video/')
          ? req.query.mimeType
          : '';
      const headerMime =
        typeof req.headers['content-type'] === 'string' &&
        req.headers['content-type'].startsWith('video/')
          ? req.headers['content-type'].split(';')[0].trim()
          : '';
      const mimeType = queryMime || headerMime || 'video/mp4';

      const sessionType =
        typeof req.query.sessionType === 'string' ? req.query.sessionType : 'MORNING_OUT';
      const expectedFlock = Number(req.query.expectedFlock) || 0;
      const language = typeof req.query.language === 'string' ? req.query.language : 'sd';
      const prompt = buildCountingPrompt(sessionType, expectedFlock, language);

      let uploadedFileName: string | null = null;

      try {
        let videoPart:
          | { inlineData: { mimeType: string; data: string } }
          | { fileData: { fileUri: string; mimeType: string } };

        if (rawBody.length <= INLINE_THRESHOLD_BYTES) {
          videoPart = {
            inlineData: {
              mimeType,
              data: rawBody.toString('base64'),
            },
          };
        } else {
          const blob = new Blob([new Uint8Array(rawBody)], { type: mimeType });
          const uploaded = await ai.files.upload({
            file: blob,
            config: { mimeType },
          });
          uploadedFileName = uploaded.name ?? null;
          if (!uploadedFileName) {
            throw new Error('Failed to obtain uploaded video handle.');
          }

          let activeFile = uploaded;
          const deadline = Date.now() + 90_000;
          while (activeFile.state === 'PROCESSING' && Date.now() < deadline) {
            await sleep(1200);
            activeFile = await ai.files.get({ name: uploadedFileName });
          }

          if (activeFile.state === 'FAILED') {
            throw new Error(activeFile.error?.message || 'Video processing failed in Gemini.');
          }
          if (!activeFile.uri) {
            throw new Error('Video URI unavailable after processing.');
          }

          videoPart = {
            fileData: {
              fileUri: activeFile.uri,
              mimeType: activeFile.mimeType || mimeType,
            },
          };
        }

        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: {
            parts: [videoPart, { text: prompt }],
          },
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                countedSheep: {
                  type: Type.INTEGER,
                  description: 'Total unique sheep and lambs counted in the video.',
                },
                adultCount: {
                  type: Type.INTEGER,
                  description: 'Estimated adult sheep counted.',
                },
                lambCount: {
                  type: Type.INTEGER,
                  description: 'Estimated young lambs counted.',
                },
                confidence: {
                  type: Type.STRING,
                  description: 'HIGH, MEDIUM, or LOW based on clarity and overlap.',
                },
                notes: {
                  type: Type.STRING,
                  description: 'Brief 1-2 sentence counting note in requested language.',
                },
              },
              required: ['countedSheep', 'adultCount', 'lambCount', 'confidence', 'notes'],
            },
          },
        });

        const parsed = JSON.parse((response.text ?? '{}').trim()) as {
          countedSheep?: number;
          adultCount?: number;
          lambCount?: number;
          confidence?: string;
          notes?: string;
        };

        res.json({
          countedSheep: Math.max(0, Math.round(Number(parsed.countedSheep) || 0)),
          adultCount: Math.max(0, Math.round(Number(parsed.adultCount) || 0)),
          lambCount: Math.max(0, Math.round(Number(parsed.lambCount) || 0)),
          confidence: String(parsed.confidence || 'MEDIUM').toUpperCase(),
          notes: String(parsed.notes || ''),
        });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Unable to analyze flock video right now.';
        console.error('Flock video count failed:', message);
        res.status(502).json({ error: message });
      } finally {
        if (uploadedFileName) {
          void ai.files.delete({ name: uploadedFileName }).catch(() => undefined);
        }
      }
    },
  );

  if (process.env.NODE_ENV !== 'production') {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FlockLedger server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
