import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  GoogleGenAI,
  ThinkingLevel,
  Type,
} from '@google/genai';
import type {
  GenerateContentParameters,
  GenerateContentResponse,
} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: 30000,
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function extractGeminiErrorInfo(err: unknown): { status: number; message: string; transient: boolean } {
  const rawMessage = err instanceof Error ? err.message : String(err ?? 'AI request failed');
  let status = typeof (err as { status?: unknown })?.status === 'number' ? ((err as { status: number }).status) : 500;
  let message = rawMessage;

  try {
    const parsed = JSON.parse(rawMessage) as { error?: { code?: number; message?: string; status?: string } };
    if (parsed?.error) {
      if (typeof parsed.error.code === 'number') status = parsed.error.code;
      if (typeof parsed.error.message === 'string') message = parsed.error.message;
    }
  } catch {
    // Raw message is plain text
  }

  const lower = message.toLowerCase();
  const transient =
    status === 503 ||
    status === 504 ||
    status === 500 ||
    status === 429 ||
    status === 404 ||
    lower.includes('high demand') ||
    lower.includes('unavailable') ||
    lower.includes('overloaded') ||
    lower.includes('deadline') ||
    lower.includes('try again') ||
    lower.includes('timeout') ||
    lower.includes('econnreset');

  return { status, message, transient };
}

async function generateContentWithRetry(
  ai: GoogleGenAI,
  params: Omit<GenerateContentParameters, 'model'>
): Promise<GenerateContentResponse> {
  const candidateModels = ['gemini-4-hydrogen', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'] as const;
  let lastError: unknown;

  for (const model of candidateModels) {
    try {
      const config =
        model === 'gemini-4-hydrogen' || model === 'gemini-3.1-flash-lite'
          ? {
              ...params.config,
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            }
          : params.config;

      return await ai.models.generateContent({
        ...params,
        model,
        config,
      });
    } catch (err) {
      lastError = err;
      const info = extractGeminiErrorInfo(err);
      if (!info.transient) {
        throw err;
      }
    }
  }

  // Final backoff retry on the fastest stable model
  await new Promise((resolve) => setTimeout(resolve, 600));
  try {
    return await ai.models.generateContent({
      ...params,
      model: 'gemini-3.5-flash-lite',
    });
  } catch (err) {
    lastError = err;
  }

  throw lastError;
}

interface SearchCandidate {
  id: string;
  titleBn: string;
  titleEn: string;
  excerptBn: string;
  excerptEn: string;
  category: string;
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '1mb' }));

  // SEO robots.txt & sitemap.xml
  app.get('/robots.txt', (_req, res) => {
    const baseUrl = process.env.APP_URL && process.env.APP_URL !== 'MY_APP_URL'
      ? process.env.APP_URL
      : 'https://chologolposhuni.com';
    res.type('text/plain').send(
      `User-agent: *\nAllow: /\nSitemap: ${baseUrl}/sitemap.xml\n`
    );
  });

  app.get('/sitemap.xml', (_req, res) => {
    const baseUrl = process.env.APP_URL && process.env.APP_URL !== 'MY_APP_URL'
      ? process.env.APP_URL
      : 'https://chologolposhuni.com';
    const categories = ['mystery', 'romantic', 'horror', 'inspiration', 'history', 'video', 'audio'];
    const urls = [
      `${baseUrl}/`,
      ...categories.map((cat) => `${baseUrl}/?category=${cat}`),
    ];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((loc) => `  <url><loc>${loc}</loc><changefreq>daily</changefreq><priority>0.8</priority></url>`).join('\n')}
</urlset>`;
    res.type('application/xml').send(xml);
  });

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'chologolposhuni.com' });
  });

  // AI Semantic Search & Smart Story Recommendations
  app.post('/api/ai/search', async (req, res) => {
    try {
      const rawQuery = typeof req.body?.query === 'string' ? req.body.query.trim().slice(0, 200) : '';
      const lang = req.body?.lang === 'en' ? 'en' : 'bn';
      const rawStories = Array.isArray(req.body?.stories) ? req.body.stories.slice(0, 40) : [];

      if (!rawQuery) {
        res.status(400).json({ error: 'Search query is required.' });
        return;
      }

      const candidates: SearchCandidate[] = rawStories
        .filter((s: unknown): s is Record<string, unknown> => typeof s === 'object' && s !== null)
        .map((s: Record<string, unknown>) => ({
          id: String(s.id ?? '').slice(0, 128),
          titleBn: String(s.titleBn ?? '').slice(0, 180),
          titleEn: String(s.titleEn ?? '').slice(0, 180),
          excerptBn: String(s.excerptBn ?? '').slice(0, 240),
          excerptEn: String(s.excerptEn ?? '').slice(0, 240),
          category: String(s.category ?? '').slice(0, 40),
        }))
        .filter((s: SearchCandidate) => s.id.length > 0);

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'AI search service is not configured. Please check GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const response = await generateContentWithRetry(ai, {
        contents: `User search query: "${rawQuery}" (Preferred UI language: ${lang}).
Understand Bengali, English, and phonetic Banglish (e.g., "bhoot" = horror, "valobasha" = romantic, "rohossho" = mystery).
Rank the most relevant stories from this catalog and suggest 4 concise follow-up search topics in ${lang === 'bn' ? 'Bengali' : 'English'}.
Catalog:
${JSON.stringify(candidates)}`,
        config: {
          systemInstruction:
            'You are the editorial search & recommendation engine for Cholo Golpo Shuni (chologolposhuni.com). Match stories semantically by theme, mood, location, and category. Return concise, natural human copy.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              matchedIds: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Ordered list of matching story IDs from most relevant to least relevant.',
              },
              suggestedQueries: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '4 short recommended search terms or themes for the reader.',
              },
              aiSummary: {
                type: Type.STRING,
                description: 'A brief 1-sentence helpful recommendation note in the requested language.',
              },
            },
            required: ['matchedIds', 'suggestedQueries', 'aiSummary'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({
        matchedIds: Array.isArray(parsed.matchedIds) ? parsed.matchedIds : [],
        suggestedQueries: Array.isArray(parsed.suggestedQueries) ? parsed.suggestedQueries : [],
        aiSummary: typeof parsed.aiSummary === 'string' ? parsed.aiSummary : '',
      });
    } catch (err) {
      const info = extractGeminiErrorInfo(err);
      console.error('AI Search Error:', info.message);
      res.status(info.status).json({ error: info.message });
    }
  });

  // AI SEO & Automated Social Share Copy Assistant
  app.post('/api/ai/seo-assist', async (req, res) => {
    try {
      const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 200) : '';
      const excerpt = typeof req.body?.excerpt === 'string' ? req.body.excerpt.trim().slice(0, 500) : '';
      const category = typeof req.body?.category === 'string' ? req.body.category.trim().slice(0, 40) : 'story';

      if (!title) {
        res.status(400).json({ error: 'Story title is required.' });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'AI SEO assistant is not configured. Please check GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const response = await generateContentWithRetry(ai, {
        contents: `Generate Google-optimized Bengali & English SEO metadata and social sharing posts for this story on chologolposhuni.com.
Category: ${category}
Title: ${title}
Excerpt: ${excerpt}`,
        config: {
          systemInstruction:
            'You are an editorial SEO strategist for chologolposhuni.com. Keep seoTitle <= 60 chars, seoDescription 120-155 chars, 5 relevant keywords, and engaging Facebook and X/Twitter share captions in Bengali.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              seoTitle: { type: Type.STRING },
              seoDescription: { type: Type.STRING },
              seoKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
              facebookPost: { type: Type.STRING },
              twitterPost: { type: Type.STRING },
            },
            required: ['seoTitle', 'seoDescription', 'seoKeywords', 'facebookPost', 'twitterPost'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err) {
      const info = extractGeminiErrorInfo(err);
      console.error('AI SEO Error:', info.message);
      res.status(info.status).json({ error: info.message });
    }
  });

  // AI Video Link -> Full Story Auto-Generator (SSRF-safe allowlisted oEmbed + Gemini)
  app.post('/api/ai/video-to-story', async (req, res) => {
    try {
      const rawUrl = typeof req.body?.videoUrl === 'string' ? req.body.videoUrl.trim().slice(0, 600) : '';
      const hint = typeof req.body?.hint === 'string' ? req.body.hint.trim().slice(0, 240) : '';

      if (!rawUrl) {
        res.status(400).json({ error: 'Video link URL is required.' });
        return;
      }

      let parsedUrl: URL;
      try {
        parsedUrl = new URL(rawUrl);
      } catch {
        res.status(400).json({ error: 'Invalid video link URL.' });
        return;
      }

      if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
        res.status(400).json({ error: 'Only HTTP/HTTPS video URLs are supported.' });
        return;
      }

      const host = parsedUrl.hostname.replace(/^www\./, '').toLowerCase();
      let detectedMediaType: 'youtube' | 'instagram' | 'tiktok' | 'audio' | 'article' = 'article';
      let videoTitle = '';
      let authorName = '';
      let thumbnailUrl = '';
      let extractedSlugContext = parsedUrl.pathname.replace(/[-_/]+/g, ' ').trim();

      if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtu.be') {
        detectedMediaType = 'youtube';
        let videoId: string | null = null;
        if (host === 'youtu.be') {
          videoId = parsedUrl.pathname.split('/').filter(Boolean)[0] ?? null;
        } else if (parsedUrl.pathname.startsWith('/shorts/') || parsedUrl.pathname.startsWith('/live/') || parsedUrl.pathname.startsWith('/embed/')) {
          videoId = parsedUrl.pathname.split('/')[2] ?? null;
        } else {
          videoId = parsedUrl.searchParams.get('v');
        }

        if (videoId && /^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
          const canonicalYt = `https://www.youtube.com/watch?v=${videoId}`;
          thumbnailUrl = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
          try {
            const oembedRes = await fetch(
              `https://www.youtube.com/oembed?url=${encodeURIComponent(canonicalYt)}&format=json`,
              { signal: AbortSignal.timeout(5000) }
            );
            if (oembedRes.ok) {
              const oembed = (await oembedRes.json()) as {
                title?: unknown;
                author_name?: unknown;
                thumbnail_url?: unknown;
              };
              if (typeof oembed.title === 'string') videoTitle = oembed.title.slice(0, 250);
              if (typeof oembed.author_name === 'string') authorName = oembed.author_name.slice(0, 120);
              if (typeof oembed.thumbnail_url === 'string' && oembed.thumbnail_url.startsWith('https://')) {
                thumbnailUrl = oembed.thumbnail_url.slice(0, 500);
              }
            }
          } catch {
            // Continue with videoId/URL context if YouTube oEmbed times out
          }
        }
      } else if (host === 'tiktok.com' || host.endsWith('.tiktok.com')) {
        detectedMediaType = 'tiktok';
        if (host === 'tiktok.com' || host === 'm.tiktok.com') {
          try {
            const oembedRes = await fetch(
              `https://www.tiktok.com/oembed?url=${encodeURIComponent(`https://www.tiktok.com${parsedUrl.pathname}`)}`,
              { signal: AbortSignal.timeout(5000) }
            );
            if (oembedRes.ok) {
              const oembed = (await oembedRes.json()) as {
                title?: unknown;
                author_name?: unknown;
                thumbnail_url?: unknown;
              };
              if (typeof oembed.title === 'string') videoTitle = oembed.title.slice(0, 250);
              if (typeof oembed.author_name === 'string') authorName = oembed.author_name.slice(0, 120);
              if (typeof oembed.thumbnail_url === 'string' && oembed.thumbnail_url.startsWith('https://')) {
                thumbnailUrl = oembed.thumbnail_url.slice(0, 500);
              }
            }
          } catch {
            // Continue with URL slug context
          }
        }
      } else if (host === 'instagram.com') {
        detectedMediaType = 'instagram';
      } else if (/\.(mp3|wav|ogg)(\?.*)?$/i.test(parsedUrl.pathname)) {
        detectedMediaType = 'audio';
      } else if (/\.(mp4|webm|m3u8)(\?.*)?$/i.test(parsedUrl.pathname)) {
        detectedMediaType = 'youtube'; // Direct video playback treated as video post
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'AI video story generator is not configured. Please check GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const response = await generateContentWithRetry(ai, {
        contents: `Generate an engaging Bengali & English editorial story for chologolposhuni.com based on this video post link and metadata.
Video URL: ${rawUrl}
Platform: ${detectedMediaType}
Extracted Video Title: ${videoTitle || '(Infer compelling Bengali narrative angle from URL context)'}
Creator / Channel: ${authorName || 'Cholo Golpo Shuni Studio'}
URL Context: ${extractedSlugContext || 'Bangla video story'}
Optional Admin Hint: ${hint || 'None'}

Keep output concise and vivid: write 2 to 3 evocative paragraphs in Bengali (contentBn, ~150-220 words) and 2 concise paragraphs in English (contentEn, ~120-160 words).`,
        config: {
          systemInstruction:
            'You are the senior Bengali literary editor and video storyteller for Cholo Golpo Shuni (chologolposhuni.com). Produce authentic, expressive Bengali headlines, short excerpts, concise 2-3 paragraph main stories (contentBn and contentEn), accurate category selection, and Google-optimized SEO tags.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              titleBn: { type: Type.STRING },
              titleEn: { type: Type.STRING },
              excerptBn: { type: Type.STRING },
              excerptEn: { type: Type.STRING },
              contentBn: { type: Type.STRING },
              contentEn: { type: Type.STRING },
              category: {
                type: Type.STRING,
                enum: ['video', 'mystery', 'romantic', 'horror', 'inspiration', 'history', 'audio'],
              },
              seoTitle: { type: Type.STRING },
              seoDescription: { type: Type.STRING },
            },
            required: [
              'titleBn',
              'titleEn',
              'excerptBn',
              'excerptEn',
              'contentBn',
              'contentEn',
              'category',
              'seoTitle',
              'seoDescription',
            ],
          },
        },
      });

      const generated = JSON.parse((response.text ?? '{}').trim()) as Record<string, unknown>;
      res.json({
        titleBn: typeof generated.titleBn === 'string' ? generated.titleBn.slice(0, 200) : videoTitle,
        titleEn: typeof generated.titleEn === 'string' ? generated.titleEn.slice(0, 200) : videoTitle,
        excerptBn: typeof generated.excerptBn === 'string' ? generated.excerptBn.slice(0, 480) : '',
        excerptEn: typeof generated.excerptEn === 'string' ? generated.excerptEn.slice(0, 480) : '',
        contentBn: typeof generated.contentBn === 'string' ? generated.contentBn.slice(0, 20000) : '',
        contentEn: typeof generated.contentEn === 'string' ? generated.contentEn.slice(0, 20000) : '',
        category: typeof generated.category === 'string' ? generated.category : 'video',
        seoTitle: typeof generated.seoTitle === 'string' ? generated.seoTitle.slice(0, 120) : '',
        seoDescription: typeof generated.seoDescription === 'string' ? generated.seoDescription.slice(0, 300) : '',
        mediaType: detectedMediaType,
        thumbnailUrl,
        videoTitle,
        authorName,
      });
    } catch (err) {
      const info = extractGeminiErrorInfo(err);
      console.error('AI Video Story Error:', info.message);
      res.status(info.status).json({ error: info.message });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { maxAge: '7d' }));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Cholo Golpo Shuni server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
