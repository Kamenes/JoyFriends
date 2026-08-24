import { createReadStream } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createAICompanionMessages } from './ai-friends-prompt.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.JOY_FRIENDS_PORT || 4888);

async function loadLocalEnvironment() {
  try {
    const source = await readFile(resolve(root, '.env.local'), 'utf8');
    source.split(/\r?\n/).forEach((line) => {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) return;
      const separator = trimmed.indexOf('=');
      if (separator < 1) return;
      const key = trimmed.slice(0, separator).trim();
      const value = trimmed.slice(separator + 1).trim().replace(/^(['"])(.*)\1$/, '$2');
      if (!process.env[key]) process.env[key] = value;
    });
  } catch {
    // Production deployments can inject these values through the process environment.
  }
}

await loadLocalEnvironment();

const aiProvider = Object.freeze({
  apiKey: process.env.XFYUN_MAAS_API_KEY || '',
  baseUrl: (process.env.XFYUN_MAAS_BASE_URL || 'https://maas-api.cn-huabei-1.xf-yun.com/v2').replace(/\/$/, ''),
  modelId: process.env.XFYUN_MAAS_MODEL_ID || 'xopdeepseekv4flash0731',
});

const mimeTypes = new Map([
  ['.css', 'text/css; charset=utf-8'],
  ['.html', 'text/html; charset=utf-8'],
  ['.ico', 'image/x-icon'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.mjs', 'text/javascript; charset=utf-8'],
  ['.mp4', 'video/mp4'],
  ['.png', 'image/png'],
  ['.svg', 'image/svg+xml'],
  ['.webp', 'image/webp'],
  ['.yaml', 'application/yaml; charset=utf-8'],
  ['.yml', 'application/yaml; charset=utf-8'],
]);

const securityHeaders = {
  'Content-Security-Policy': "default-src 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob: https:; connect-src 'self' https: wss:; frame-src 'self'; form-action 'self'",
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(self)',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
};

function respond(res, statusCode, body, extraHeaders = {}) {
  res.writeHead(statusCode, { ...securityHeaders, 'Content-Type': 'text/plain; charset=utf-8', ...extraHeaders });
  res.end(body);
}

function respondJson(res, statusCode, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    ...securityHeaders,
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(body);
}

async function readJsonBody(req, maxBytes = 64 * 1024) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBytes) throw Object.assign(new Error('Request body is too large'), { status: 413 });
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
  } catch {
    throw Object.assign(new Error('Request body must be valid JSON'), { status: 400 });
  }
}

async function handleAICompanionChat(req, res) {
  if (!aiProvider.apiKey) {
    respondJson(res, 503, { code: 'AI_NOT_CONFIGURED', message: 'AI Friends is not configured on this server.' });
    return;
  }

  try {
    const body = await readJsonBody(req);
    if (!body || typeof body !== 'object' || Array.isArray(body) || typeof body.message !== 'string' || !body.message.trim()) {
      respondJson(res, 400, { code: 'INVALID_CHAT_REQUEST', message: 'Enter a message for your Bird Friend.' });
      return;
    }

    const { profile, messages } = createAICompanionMessages({
      birdId: body.birdId,
      profile: body.profile,
      recentMessages: body.recentMessages,
      message: body.message,
    });
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 45000);
    let upstream;
    try {
      upstream = await fetch(`${aiProvider.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${aiProvider.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: aiProvider.modelId,
          messages,
          stream: false,
          temperature: 0.85,
          max_tokens: 700,
          search_disable: true,
          enable_thinking: false,
        }),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeout);
    }

    const contentType = upstream.headers.get('content-type') || '';
    const payload = contentType.includes('application/json') ? await upstream.json() : null;
    if (!upstream.ok) {
      const status = upstream.status === 429 ? 429 : upstream.status >= 500 ? 503 : 502;
      const message = upstream.status === 401 || upstream.status === 403
        ? 'AI Friends credentials were rejected by the model provider.'
        : upstream.status === 429
          ? 'AI Friends is receiving too many messages. Please try again shortly.'
          : 'The AI Friends model could not complete this reply.';
      respondJson(res, status, { code: 'MODEL_PROVIDER_ERROR', message });
      return;
    }

    const message = payload?.choices?.[0]?.message?.content;
    if (typeof message !== 'string' || !message.trim()) {
      respondJson(res, 502, { code: 'EMPTY_MODEL_RESPONSE', message: 'AI Friends returned an empty reply.' });
      return;
    }

    respondJson(res, 200, {
      message: message.trim().slice(0, 2400),
      friend: { id: profile.id, name: profile.displayName, species: profile.species },
    });
  } catch (error) {
    if (error?.name === 'AbortError') {
      respondJson(res, 504, { code: 'MODEL_TIMEOUT', message: 'AI Friends took too long to reply. Please try again.' });
      return;
    }
    const status = Number.isInteger(error?.status) ? error.status : 500;
    respondJson(res, status, {
      code: status < 500 ? 'INVALID_REQUEST' : 'AI_PROXY_ERROR',
      message: status < 500 ? error.message : 'AI Friends could not reply right now.',
    });
  }
}

const server = createServer(async (req, res) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url || '/', 'http://localhost').pathname);
  } catch {
    respond(res, 400, 'Bad request');
    return;
  }

  if (pathname === '/api/ai-friends/chat') {
    if (req.method !== 'POST') {
      respondJson(res, 405, { code: 'METHOD_NOT_ALLOWED', message: 'Method not allowed' }, { Allow: 'POST' });
      return;
    }
    await handleAICompanionChat(req, res);
    return;
  }

  if (!['GET', 'HEAD'].includes(req.method || '')) {
    respond(res, 405, 'Method not allowed', { Allow: 'GET, HEAD' });
    return;
  }

  const relativePath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  let filePath = resolve(root, relativePath);
  if (filePath !== root && !filePath.startsWith(`${root}${sep}`)) {
    respond(res, 403, 'Forbidden');
    return;
  }

  try {
    const info = await stat(filePath);
    if (info.isDirectory()) {
      filePath = resolve(filePath, 'index.html');
      await stat(filePath);
    }
    const extension = extname(filePath).toLowerCase();
    const isDocument = extension === '.html' || filePath.endsWith('runtime-config.js');
    const headers = {
      ...securityHeaders,
      'Content-Type': mimeTypes.get(extension) || 'application/octet-stream',
      'Content-Length': info.isDirectory() ? undefined : info.size,
      'Cache-Control': isDocument ? 'no-store' : extension === '.jpg' ? 'public, max-age=86400' : 'public, max-age=3600',
    };
    if (filePath.endsWith('avatar-3d.html')) {
      headers['Content-Security-Policy'] = "default-src 'self'; base-uri 'none'; frame-ancestors 'self'; object-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:";
      headers['X-Frame-Options'] = 'SAMEORIGIN';
    }
    Object.keys(headers).forEach((key) => headers[key] === undefined && delete headers[key]);
    res.writeHead(200, headers);
    if (req.method === 'HEAD') res.end();
    else createReadStream(filePath).pipe(res);
  } catch {
    respond(res, 404, 'Not found');
  }
});

server.listen(port, '127.0.0.1', () => {
  process.stdout.write(`Joy Friends is running at http://127.0.0.1:${port}\n`);
});
