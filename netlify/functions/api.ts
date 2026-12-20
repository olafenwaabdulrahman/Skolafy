import { GoogleGenAI } from '@google/genai';

/**
 * Netlify Serverless API Proxy (`/api/*`).
 *
 * Security model:
 *   User Browser -> Netlify Serverless Function (`/api/*`) -> Gemini / Paystack
 *
 * All secret keys live exclusively in server-side `process.env` (never `VITE_*`,
 * never bundled into `dist/`, never returned to the browser).
 */

export const config = {
  path: '/api/*',
};

const cleanEnvKey = (val?: string): string | undefined => {
  if (!val) return undefined;
  const trimmed = val.trim();
  if (!trimmed || trimmed === 'undefined' || trimmed === 'null') return undefined;
  return trimmed;
};

const isAllowedOrigin = (origin: string | null): boolean => {
  if (!origin) return false;
  try {
    const url = new URL(origin);
    if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') return true;
    if (url.protocol === 'https:' && url.hostname.endsWith('.netlify.app')) return true;

    const appUrl = cleanEnvKey(process.env.APP_URL);
    if (appUrl) {
      try {
        if (new URL(appUrl).origin === url.origin) return true;
      } catch {}
    }

    const extraOrigins = (process.env.ALLOWED_ORIGINS || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    return extraOrigins.includes(url.origin);
  } catch {
    return false;
  }
};

const buildSecurityHeaders = (origin: string | null): Record<string, string> => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, no-cache, must-revalidate',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-DNS-Prefetch-Control': 'off',
  };
  if (origin && isAllowedOrigin(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Vary'] = 'Origin';
    headers['Access-Control-Allow-Methods'] = 'GET,POST,OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization';
  }
  return headers;
};

const jsonResponse = (body: unknown, status: number, origin: string | null): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: buildSecurityHeaders(origin),
  });

const resolveSafeCallbackOrigin = (req: Request): string => {
  const reqOrigin = req.headers.get('origin');
  if (reqOrigin && isAllowedOrigin(reqOrigin)) return reqOrigin;
  const appUrl = cleanEnvKey(process.env.APP_URL);
  if (appUrl) {
    try {
      return new URL(appUrl).origin;
    } catch {}
  }
  const url = new URL(req.url);
  return url.origin;
};

// Lightweight per-instance sliding-window rate limiter
const rateBuckets = new Map<string, number[]>();
const checkRateLimit = (key: string, maxRequests: number, windowMs: number): boolean => {
  const now = Date.now();
  const timestamps = (rateBuckets.get(key) || []).filter((t) => now - t < windowMs);
  if (timestamps.length >= maxRequests) {
    rateBuckets.set(key, timestamps);
    return false;
  }
  timestamps.push(now);
  rateBuckets.set(key, timestamps);
  if (rateBuckets.size > 500) {
    for (const [k, v] of rateBuckets.entries()) {
      if (v.every((t) => now - t >= windowMs)) rateBuckets.delete(k);
    }
  }
  return true;
};

const getClientIp = (req: Request): string => {
  const nfIp = req.headers.get('x-nf-client-connection-ip');
  if (nfIp) return nfIp.trim();
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  return 'unknown';
};

const getPromptTextFromContents = (contents: any): string => {
  if (!contents) return '';
  if (typeof contents === 'string') return contents;
  if (Array.isArray(contents)) {
    return contents
      .map((c: any) => {
        if (!c) return '';
        if (typeof c === 'string') return c;
        if (Array.isArray(c.parts)) return c.parts.map((p: any) => p?.text || '').join(' ');
        return '';
      })
      .join(' ');
  }
  if (Array.isArray(contents.parts)) {
    return contents.parts.map((p: any) => p?.text || '').join(' ');
  }
  return '';
};

const normalizeGeminiContents = (rawContents: any) => {
  if (Array.isArray(rawContents)) {
    if (rawContents.length === 1 && rawContents[0]?.parts?.length === 1 && rawContents[0].parts[0]?.text) {
      return rawContents[0].parts[0].text;
    }
    return rawContents.map((c: any) => {
      if (typeof c === 'string') return c;
      const role = c?.role === 'model' || c?.role === 'assistant' ? 'model' : 'user';
      const parts = Array.isArray(c?.parts) ? c.parts : c?.text ? [{ text: c.text }] : [];
      return { role, parts };
    });
  }
  return rawContents;
};

const buildCleanGeminiConfig = (rawConfig: any, omitUnsupportedForGemma = false) => {
  const clean: Record<string, any> = {};
  if (!rawConfig || typeof rawConfig !== 'object') return clean;
  for (const [k, v] of Object.entries(rawConfig)) {
    if (v === undefined || v === null) continue;
    if (omitUnsupportedForGemma && (k === 'tools' || k === 'toolConfig' || k === 'thinkingConfig')) continue;
    clean[k] = v;
  }
  return clean;
};

const generateAutonomousBackupResponse = (prompt: string, model: string): string => {
  return `### Skolafy AI Standby Response (${model})

I am currently operating in standby mode because the server AI keys are temporarily rate-limited or not yet configured.

**Your Prompt Summary:**
> ${prompt.slice(0, 240)}${prompt.length > 240 ? '...' : ''}

**Next Steps:**
1. Verify your server-side AI key (\`GEMINI_API_KEY\`) is configured in your hosting environment variables.
2. Retry your request in a moment.`;
};

const parseJsonBody = async (req: Request): Promise<any | null> => {
  const contentLength = Number(req.headers.get('content-length') || '0');
  if (contentLength > 1_048_576) return null;
  try {
    const text = await req.text();
    if (text.length > 1_048_576) return null;
    return text ? JSON.parse(text) : {};
  } catch {
    return null;
  }
};

const isValidEmail = (email: unknown): email is string =>
  typeof email === 'string' && email.length > 3 && email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

export default async function handler(req: Request): Promise<Response> {
  const origin = req.headers.get('origin');
  const url = new URL(req.url);
  const pathname = url.pathname.replace(/\/+$/, '');
  const ip = getClientIp(req);

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: buildSecurityHeaders(origin) });
  }

  // Reject cross-origin requests from unrecognized domains
  if (origin && !isAllowedOrigin(origin)) {
    return jsonResponse({ error: 'Origin not allowed' }, 403, null);
  }

  // GET /api/health
  if (req.method === 'GET' && pathname === '/api/health') {
    return jsonResponse(
      {
        status: 'ok',
        timestamp: new Date().toISOString(),
        provider: 'Skolafy Serverless Proxy',
      },
      200,
      origin
    );
  }

  // GET /api/config-check (booleans only — never expose key prefixes or values)
  if (req.method === 'GET' && pathname === '/api/config-check') {
    const geminiKey = cleanEnvKey(process.env.GEMINI_API_KEY);
    const gemmaKey = cleanEnvKey(process.env.GEMMA_API_KEY);
    const openRouterKey = cleanEnvKey(process.env.OPENROUTER_API_KEY);
    const groqKey =
      cleanEnvKey(process.env.GROQ_API_KEY) ||
      cleanEnvKey(process.env.GROK_API_KEY) ||
      cleanEnvKey(process.env.XAI_API_KEY);

    return jsonResponse(
      {
        paystack: !!cleanEnvKey(process.env.PAYSTACK_SECRET_KEY),
        appUrl: !!cleanEnvKey(process.env.APP_URL),
        gemini: !!geminiKey && geminiKey.length > 5,
        gemma: !!(gemmaKey || geminiKey || openRouterKey),
        gemmaDedicated: !!gemmaKey,
        openrouter: !!openRouterKey,
        groq: !!groqKey,
      },
      200,
      origin
    );
  }

  // POST /api/ai/generate
  if (req.method === 'POST' && pathname === '/api/ai/generate') {
    if (!checkRateLimit(`ai:${ip}`, 30, 60_000)) {
      return jsonResponse({ error: 'Too many AI requests. Please wait a minute and try again.' }, 429, origin);
    }

    const body = await parseJsonBody(req);
    if (!body || !body.contents) {
      return jsonResponse({ error: 'Invalid or missing AI prompt payload.' }, 400, origin);
    }

    const geminiKey = cleanEnvKey(process.env.GEMINI_API_KEY);
    const gemmaKey = cleanEnvKey(process.env.GEMMA_API_KEY);
    const openRouterKey = cleanEnvKey(process.env.OPENROUTER_API_KEY);
    const groqKey =
      cleanEnvKey(process.env.GROQ_API_KEY) ||
      cleanEnvKey(process.env.GROK_API_KEY) ||
      cleanEnvKey(process.env.XAI_API_KEY);

    const { model, contents, config: aiConfig } = body;
    const requestedModel =
      typeof model === 'string' && model.trim() ? model.trim().slice(0, 100) : 'gemini-3-flash-preview';
    const isGemmaRequest = requestedModel.toLowerCase().includes('gemma');
    const isLlamaRequest = requestedModel.toLowerCase().includes('llama');
    const isJsonMode = aiConfig?.responseMimeType === 'application/json';

    const pool = ['gemini-3-flash-preview', 'gemini-3.1-pro-preview', 'gemini-helium'];
    const modelsToTry =
      isLlamaRequest || isGemmaRequest
        ? [...pool]
        : [requestedModel, ...pool.filter((m) => m !== requestedModel)];

    const finalContents = normalizeGeminiContents(contents);
    let success = false;
    let responseText = '';
    let usedModel = '';
    let fallbackTriggered = false;

    // 1A: Direct Gemma 4 31B via Google AI or OpenRouter
    if (isGemmaRequest) {
      const googleGemmaKey = gemmaKey || geminiKey;
      const gemmaModelId = 'gemma-4-31b-it';

      if (googleGemmaKey) {
        const gemmaAI = new GoogleGenAI({ apiKey: googleGemmaKey });
        try {
          const response = await gemmaAI.models.generateContent({
            model: gemmaModelId,
            contents: finalContents,
            config: buildCleanGeminiConfig(aiConfig, true),
          });
          if (response?.text) {
            responseText = response.text;
            usedModel = gemmaModelId;
            success = true;
          }
        } catch (err: any) {
          console.warn('Gemma primary call failed:', err?.message || err);
          try {
            const systemPrefix = aiConfig?.systemInstruction ? `${aiConfig.systemInstruction}\n\n` : '';
            const jsonHint = isJsonMode ? '\n\nReturn ONLY valid JSON with no markdown fences.' : '';
            const promptText = `${systemPrefix}${getPromptTextFromContents(contents)}${jsonHint}`;
            const retryRes = await gemmaAI.models.generateContent({
              model: gemmaModelId,
              contents: promptText,
              config: typeof aiConfig?.temperature === 'number' ? { temperature: aiConfig.temperature } : undefined,
            });
            if (retryRes?.text) {
              responseText = retryRes.text;
              usedModel = gemmaModelId;
              success = true;
            }
          } catch (retryErr: any) {
            console.error('Gemma retry failed:', retryErr?.message || retryErr);
          }
        }
      }

      if (!success && openRouterKey) {
        try {
          const orRes = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${openRouterKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              model: 'google/gemma-4-31b-it',
              messages: [
                { role: 'system', content: aiConfig?.systemInstruction || 'You are Skolafy AI, an elite educational agent.' },
                { role: 'user', content: getPromptTextFromContents(contents) },
              ],
              temperature: aiConfig?.temperature ?? (isJsonMode ? 0.2 : 0.7),
              ...(isJsonMode ? { response_format: { type: 'json_object' } } : {}),
            }),
            signal: AbortSignal.timeout(20_000),
          });
          const orData: any = await orRes.json();
          const content = orData?.choices?.[0]?.message?.content;
          if (orRes.ok && content) {
            responseText = content;
            usedModel = 'google/gemma-4-31b-it';
            success = true;
          }
        } catch (err: any) {
          console.error('OpenRouter call failed:', err?.message || err);
        }
      }
    }

    // 1B: Direct Groq / xAI
    if (!success && isLlamaRequest && groqKey) {
      try {
        const isXAI =
          groqKey.startsWith('xai-') ||
          !!cleanEnvKey(process.env.XAI_API_KEY) ||
          (!!cleanEnvKey(process.env.GROK_API_KEY) && !cleanEnvKey(process.env.GROQ_API_KEY));
        const endpoint = isXAI
          ? 'https://api.x.ai/v1/chat/completions'
          : 'https://api.groq.com/openai/v1/chat/completions';
        const groqModel = isXAI ? 'grok-beta' : 'openai/gpt-oss-20b';

        const groqRes = await fetch(endpoint, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${groqKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: groqModel,
            messages: [
              { role: 'system', content: aiConfig?.systemInstruction || 'You are Skolafy AI, an elite educational agent.' },
              { role: 'user', content: getPromptTextFromContents(contents) },
            ],
            temperature: aiConfig?.temperature ?? (isJsonMode ? 0.2 : 0.7),
            ...(isJsonMode ? { response_format: { type: 'json_object' } } : {}),
          }),
          signal: AbortSignal.timeout(15_000),
        });
        const groqData: any = await groqRes.json();
        const content = groqData?.choices?.[0]?.message?.content;
        if (groqRes.ok && content) {
          responseText = content;
          usedModel = groqModel;
          success = true;
        }
      } catch (err: any) {
        console.error('Groq/xAI call failed:', err?.message || err);
      }
    }

    // 2: Gemini models pool
    if (!success && geminiKey) {
      const ai = new GoogleGenAI({ apiKey: geminiKey });
      for (const attemptModel of modelsToTry) {
        try {
          const finalConfig = buildCleanGeminiConfig(aiConfig);
          if (isLlamaRequest) {
            finalConfig.systemInstruction = `[MODE: STRUCTURED TUTOR] Deliver hyper-organized, technical, authoritative responses with clear bullet points.\n${finalConfig.systemInstruction || ''}`;
          }
          const response = await ai.models.generateContent({
            model: attemptModel,
            contents: finalContents,
            config: Object.keys(finalConfig).length > 0 ? finalConfig : undefined,
          });
          if (response?.text) {
            responseText = response.text;
            usedModel = attemptModel;
            success = true;
            fallbackTriggered = attemptModel !== requestedModel;
            break;
          }
        } catch (err: any) {
          console.error(`Model ${attemptModel} failed:`, err?.message || err);
        }
      }
    }

    // 3: Standby fallback
    if (!success) {
      fallbackTriggered = true;
      responseText = generateAutonomousBackupResponse(getPromptTextFromContents(contents), requestedModel);
      usedModel = 'standby';
    }

    return jsonResponse(
      {
        text: responseText,
        fallback: fallbackTriggered,
        modelUsed: usedModel,
      },
      200,
      origin
    );
  }

  // POST /api/create-checkout-session
  if (req.method === 'POST' && pathname === '/api/create-checkout-session') {
    if (!checkRateLimit(`pay:${ip}`, 20, 60_000)) {
      return jsonResponse({ error: 'Too many payment requests. Please wait a moment.' }, 429, origin);
    }
    const secretKey = cleanEnvKey(process.env.PAYSTACK_SECRET_KEY);
    if (!secretKey) {
      return jsonResponse({ error: 'Payment service is not configured on the server.' }, 500, origin);
    }
    const body = await parseJsonBody(req);
    const email = body?.email;
    const plan = body?.plan;
    if (!isValidEmail(email)) {
      return jsonResponse({ error: 'A valid email address is required.' }, 400, origin);
    }
    const validPlan = plan === 'weekly' || plan === 'yearly' ? plan : 'monthly';
    const amount = validPlan === 'weekly' ? 100000 : validPlan === 'yearly' ? 1500000 : 250000;
    const appBaseUrl = resolveSafeCallbackOrigin(req);

    try {
      const psRes = await fetch('https://api.paystack.co/transaction/initialize', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${secretKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          amount,
          currency: 'NGN',
          callback_url: `${appBaseUrl}/dashboard?success=true&plan=${encodeURIComponent(validPlan)}`,
          metadata: {
            plan: validPlan,
            custom_fields: [{ display_name: 'Plan', variable_name: 'plan', value: validPlan }],
          },
        }),
        signal: AbortSignal.timeout(15_000),
      });
      const psData: any = await psRes.json();
      if (!psRes.ok || !psData?.data?.authorization_url) {
        return jsonResponse({ error: 'Failed to initiate payment.' }, 502, origin);
      }
      return jsonResponse({ authorization_url: psData.data.authorization_url }, 200, origin);
    } catch (err: any) {
      console.error('Paystack checkout error:', err?.message || err);
      return jsonResponse({ error: 'Failed to initiate payment.' }, 502, origin);
    }
  }

  // POST /api/buy-tokens
  if (req.method === 'POST' && pathname === '/api/buy-tokens') {
    if (!checkRateLimit(`pay:${ip}`, 20, 60_000)) {
      return jsonResponse({ error: 'Too many payment requests. Please wait a moment.' }, 429, origin);
    }
    const secretKey = cleanEnvKey(process.env.PAYSTACK_SECRET_KEY);
    if (!secretKey) {
      return jsonResponse({ error: 'Payment service is not configured on the server.' }, 500, origin);
    }
    const body = await parseJsonBody(req);
    const email = body?.email;
    const userId = typeof body?.userId === 'string' ? body.userId.trim() : '';
    const numericTokens = Math.floor(Number(body?.tokens));
    if (!isValidEmail(email) || !userId || userId.length > 128 || !Number.isFinite(numericTokens) || numericTokens < 100 || numericTokens > 1_000_000) {
      return jsonResponse({ error: 'Valid email, user ID, and token quantity (100–1,000,000) are required.' }, 400, origin);
    }

    const amountNgn = Math.round(numericTokens / 2);
    const amountKobo = Math.round(amountNgn * 100);
    const appBaseUrl = resolveSafeCallbackOrigin(req);

    try {
      const psRes = await fetch('https://api.paystack.co/transaction/initialize', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${secretKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          amount: amountKobo,
          currency: 'NGN',
          callback_url: `${appBaseUrl}/dashboard?success=true&tokens=${numericTokens}`,
          metadata: {
            userId,
            tokens: numericTokens,
            amountNgn,
            type: 'token_purchase',
            custom_fields: [
              { display_name: 'Tokens', variable_name: 'tokens', value: numericTokens },
              { display_name: 'Amount NGN', variable_name: 'amountNgn', value: amountNgn },
            ],
          },
        }),
        signal: AbortSignal.timeout(15_000),
      });
      const psData: any = await psRes.json();
      if (!psRes.ok || !psData?.data?.authorization_url) {
        return jsonResponse({ error: 'Failed to initiate token payment.' }, 502, origin);
      }
      return jsonResponse({ authorization_url: psData.data.authorization_url }, 200, origin);
    } catch (err: any) {
      console.error('Paystack buy-tokens error:', err?.message || err);
      return jsonResponse({ error: 'Failed to initiate token payment.' }, 502, origin);
    }
  }

  // POST /api/buy-course
  if (req.method === 'POST' && pathname === '/api/buy-course') {
    if (!checkRateLimit(`pay:${ip}`, 20, 60_000)) {
      return jsonResponse({ error: 'Too many payment requests. Please wait a moment.' }, 429, origin);
    }
    const secretKey = cleanEnvKey(process.env.PAYSTACK_SECRET_KEY);
    if (!secretKey) {
      return jsonResponse({ error: 'Payment service is not configured on the server.' }, 500, origin);
    }
    const body = await parseJsonBody(req);
    const email = body?.email;
    const courseId = typeof body?.courseId === 'string' ? body.courseId.trim() : '';
    const userId = typeof body?.userId === 'string' ? body.userId.trim() : '';
    const teacherUid = typeof body?.teacherUid === 'string' ? body.teacherUid.trim() : '';
    const numericPrice = Number(body?.priceNgn);

    if (
      !isValidEmail(email) ||
      !courseId ||
      courseId.length > 128 ||
      !userId ||
      userId.length > 128 ||
      !teacherUid ||
      teacherUid.length > 128 ||
      !Number.isFinite(numericPrice) ||
      numericPrice <= 0 ||
      numericPrice > 5_000_000
    ) {
      return jsonResponse({ error: 'Valid email, course ID, user ID, teacher ID, and price are required.' }, 400, origin);
    }

    const amountKobo = Math.round(numericPrice * 100);
    const appBaseUrl = resolveSafeCallbackOrigin(req);

    try {
      const psRes = await fetch('https://api.paystack.co/transaction/initialize', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${secretKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          amount: amountKobo,
          currency: 'NGN',
          callback_url: `${appBaseUrl}/dashboard?success=true&courseId=${encodeURIComponent(courseId)}&priceNgn=${encodeURIComponent(String(numericPrice))}&teacherUid=${encodeURIComponent(teacherUid)}`,
          metadata: {
            userId,
            courseId,
            priceNgn: numericPrice,
            teacherUid,
            type: 'course_purchase',
            custom_fields: [
              { display_name: 'Course ID', variable_name: 'courseId', value: courseId },
              { display_name: 'Price NGN', variable_name: 'priceNgn', value: numericPrice },
            ],
          },
        }),
        signal: AbortSignal.timeout(15_000),
      });
      const psData: any = await psRes.json();
      if (!psRes.ok || !psData?.data?.authorization_url) {
        return jsonResponse({ error: 'Failed to initiate course payment.' }, 502, origin);
      }
      return jsonResponse({ authorization_url: psData.data.authorization_url }, 200, origin);
    } catch (err: any) {
      console.error('Paystack buy-course error:', err?.message || err);
      return jsonResponse({ error: 'Failed to initiate course payment.' }, 502, origin);
    }
  }

  // GET /api/verify-payment
  if (req.method === 'GET' && pathname === '/api/verify-payment') {
    if (!checkRateLimit(`verify:${ip}`, 30, 60_000)) {
      return jsonResponse({ verified: false, error: 'Too many verification requests.' }, 429, origin);
    }
    const secretKey = cleanEnvKey(process.env.PAYSTACK_SECRET_KEY);
    if (!secretKey) {
      return jsonResponse({ verified: false, error: 'Payment service is not configured.' }, 500, origin);
    }
    const reference = (url.searchParams.get('reference') || '').trim();
    if (!reference || reference.length > 200 || !/^[A-Za-z0-9._-]+$/.test(reference)) {
      return jsonResponse({ verified: false, error: 'Valid payment reference is required.' }, 400, origin);
    }

    try {
      const psRes = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
        headers: { Authorization: `Bearer ${secretKey}` },
        signal: AbortSignal.timeout(15_000),
      });
      const psData: any = await psRes.json();
      const txData = psData?.data;
      if (psRes.ok && txData && txData.status === 'success') {
        return jsonResponse(
          {
            verified: true,
            amountKobo: txData.amount,
            currency: txData.currency,
            metadata: txData.metadata || {},
            reference: txData.reference,
          },
          200,
          origin
        );
      }
      return jsonResponse({ verified: false, status: txData?.status || 'failed' }, 200, origin);
    } catch (err: any) {
      console.error('Paystack verify error:', err?.message || err);
      return jsonResponse({ verified: false, error: 'Could not verify payment reference.' }, 502, origin);
    }
  }

  return jsonResponse({ error: 'API route not found' }, 404, origin);
}
