/**
 * I-E-M Badge Verification — Cloudflare Worker front door.
 *
 * The badge site itself is a static build (dist/) served through Workers
 * Static Assets (the ASSETS binding). This Worker adds the two server-side
 * pieces a static site cannot do:
 *
 * 1. The tracked scan route — GET /s/<serial>
 *    The "sub" QR on every I-E-M company badge points here. The scan is
 *    logged (time, serial, IP, rough geo from the IP via request.cf, and a
 *    plain device label from the user agent — data only, no names), then
 *    the scanner is redirected (302) to the normal verification page
 *    /verify/<serial>, so they land on the same company page either way.
 *
 * 2. The owner-only scan log — GET /owner/scans
 *    Requires the OWNER_KEY secret (header `x-owner-key` or
 *    `Authorization: Bearer <key>`). Returns the most recent scans from the
 *    SCAN_LOG KV namespace (HTML, or JSON with ?format=json). There is no
 *    public log page.
 *
 * Everything else falls through to the static assets.
 *
 * Deploy (owner's wrangler, from the repo root):
 *   npm run build
 *   npx wrangler kv namespace create SCAN_LOG   # once; put the id in wrangler.toml
 *   npx wrangler secret put OWNER_KEY           # once; the owner picks the key
 *   npx wrangler deploy
 */

import { buildScanRecord, normalizeSerial } from './scanShared';

interface KVNamespaceLike {
  get(key: string): Promise<string | null>;
  put(key: string, value: string): Promise<void>;
  list(options?: {
    prefix?: string;
    limit?: number;
  }): Promise<{ keys: Array<{ name: string }> }>;
}

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  SCAN_LOG?: KVNamespaceLike;
  OWNER_KEY?: string;
}

interface CfProperties {
  city?: string;
  region?: string;
  country?: string;
}

const MAX_SCANS_RETURNED = 200;

async function handleTrackedScan(
  request: Request,
  env: Env,
  serialRaw: string,
): Promise<Response> {
  const serial = normalizeSerial(serialRaw);
  if (!serial) return Response.redirect(new URL('/', request.url), 302);

  const cf = (request as unknown as { cf?: CfProperties }).cf;
  const record = buildScanRecord(serial, {
    ip: request.headers.get('cf-connecting-ip'),
    userAgent: request.headers.get('user-agent'),
    cf,
  });

  // The record is always written to the Worker log; KV is the durable,
  // owner-readable store when it is bound. Logging must never block the
  // scanner's redirect, so failures are swallowed on purpose.
  console.log(JSON.stringify({ scan: record }));
  if (env.SCAN_LOG) {
    const key = `scan:${record.t}:${serial}:${Math.random()
      .toString(36)
      .slice(2, 8)}`;
    try {
      await env.SCAN_LOG.put(key, JSON.stringify(record));
    } catch {
      /* the redirect matters more than the log write */
    }
  }

  return Response.redirect(new URL(`/verify/${serial}`, request.url), 302);
}

function ownerAuthorized(request: Request, env: Env): boolean {
  if (!env.OWNER_KEY) return false;
  const headerKey = request.headers.get('x-owner-key');
  const bearer = request.headers
    .get('authorization')
    ?.replace(/^Bearer\s+/i, '');
  return headerKey === env.OWNER_KEY || bearer === env.OWNER_KEY;
}

async function handleOwnerScans(
  request: Request,
  env: Env,
): Promise<Response> {
  if (!env.OWNER_KEY) {
    return new Response('Owner scan view is not configured (OWNER_KEY).', {
      status: 503,
      headers: { 'cache-control': 'no-store' },
    });
  }
  if (!ownerAuthorized(request, env)) {
    return new Response('Unauthorized.', {
      status: 401,
      headers: { 'cache-control': 'no-store' },
    });
  }
  if (!env.SCAN_LOG) {
    return new Response('Scan log store (SCAN_LOG KV) is not bound.', {
      status: 503,
      headers: { 'cache-control': 'no-store' },
    });
  }

  const { keys } = await env.SCAN_LOG.list({
    prefix: 'scan:',
    limit: MAX_SCANS_RETURNED,
  });
  const records: Array<Record<string, unknown>> = [];
  for (const { name } of keys.slice(-MAX_SCANS_RETURNED)) {
    const raw = await env.SCAN_LOG.get(name);
    if (raw) {
      try {
        records.push(JSON.parse(raw) as Record<string, unknown>);
      } catch {
        /* skip a malformed entry rather than failing the whole view */
      }
    }
  }
  records.sort((a, b) => String(b.t).localeCompare(String(a.t)));

  const url = new URL(request.url);
  if (url.searchParams.get('format') === 'json') {
    return new Response(JSON.stringify(records, null, 2), {
      headers: {
        'content-type': 'application/json',
        'cache-control': 'no-store',
      },
    });
  }

  const esc = (v: unknown) =>
    String(v ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  const rows = records
    .map(
      (r) =>
        `<tr><td>${esc(r.t)}</td><td>${esc(r.serial)}</td><td>${esc(
          r.geo,
        )}</td><td>${esc(r.device)}</td><td>${esc(r.ip)}</td></tr>`,
    )
    .join('');
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<title>Badge scans — owner only</title>
<style>body{background:#0b0b0d;color:#f5efdd;font-family:Georgia,serif;margin:2rem}
h1{color:#d4af37;letter-spacing:2px}table{border-collapse:collapse;width:100%}
td,th{border:1px solid #d4af37;padding:.4rem .6rem;text-align:left;font-size:.9rem}
th{color:#d4af37}</style></head><body>
<h1>BADGE SCANS — OWNER ONLY</h1>
<p>${records.length} most recent tracked scans (newest first). Data only: time, badge, rough location from IP, device.</p>
<table><tr><th>Time (UTC)</th><th>Badge</th><th>Rough location</th><th>Device</th><th>IP</th></tr>${rows}</table>
</body></html>`;
  return new Response(html, {
    headers: { 'content-type': 'text/html', 'cache-control': 'no-store' },
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    const scanMatch = url.pathname.match(/^\/s\/(.+)$/);
    if (scanMatch && request.method === 'GET') {
      return handleTrackedScan(request, env, scanMatch[1]);
    }

    if (url.pathname === '/owner/scans' && request.method === 'GET') {
      return handleOwnerScans(request, env);
    }

    return env.ASSETS.fetch(request);
  },
};
