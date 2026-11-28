import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { buildScanRecord, normalizeSerial } from './worker/scanShared';

/**
 * Tiny local data API (DEV SERVER ONLY).
 *
 * - POST /api/console/login  { passphrase } -> { ok } — checks the passphrase
 *   against console.config.json in the project root. That file is read by the
 *   dev server only; it is never bundled into the built site.
 * - PUT  /api/data/badges | /api/data/contracts — writes the JSON data files
 *   under public/data/. Requires the console passphrase in the
 *   `x-console-passphrase` header.
 * - POST /api/misplaced/request { phone } — starts the public
 *   "Misplaced your badge?" flow: finds the ACTIVE badge tied to that phone
 *   number and generates a one-time code. *** THE CODE DELIVERY IS SIMULATED
 *   in this pre-deploy build — no SMS provider is connected. The code is
 *   returned in the response (devCode) so the flow can be tested locally. ***
 * - POST /api/misplaced/confirm { phone, code } — on a correct code, the
 *   badge is deactivated immediately (status "revoked", reason
 *   "reported misplaced", with a timestamp), before any sign-in.
 *
 * - GET /s/<serial> — DEV PARITY for the Worker's tracked scan route: the
 *   scan is appended to scan-log.jsonl in the project root (time, serial,
 *   IP, geo "unknown" locally — Cloudflare supplies the real geo on the
 *   deployed Worker via request.cf — and a plain device label), then the
 *   scanner is redirected (302) to /verify/<serial>.
 * - GET /owner/scans — DEV PARITY for the owner-only scan log: requires
 *   the console passphrase in the `x-console-passphrase` header; returns
 *   the logged scans as JSON. On the deployed Worker this is /owner/scans
 *   gated by the OWNER_KEY secret instead.
 *
 * Reads need no API: the app fetches /data/badges.json and
 * /data/contracts.json as static files (they live in public/data/), which
 * works in dev, in `vite preview`, and in any static deployment of dist/.
 * Writes only work while the Vite dev server is running — see the build note.
 */
function badgeDataApi(): Plugin {
  const root = process.cwd();
  const configPath = resolve(root, 'console.config.json');
  const dataDir = resolve(root, 'public/data');
  const badgesPath = resolve(dataDir, 'badges.json');

  const pendingCodes = new Map<
    string,
    { code: string; serial: string; expiresAt: number }
  >();

  const readPassphrase = (): string => {
    try {
      const cfg = JSON.parse(readFileSync(configPath, 'utf-8')) as {
        passphrase?: string;
      };
      return cfg.passphrase ?? '';
    } catch {
      return '';
    }
  };

  const readBody = (req: NodeJS.ReadableStream): Promise<string> =>
    new Promise((resolveBody) => {
      let data = '';
      req.on('data', (chunk) => {
        data += chunk;
      });
      req.on('end', () => resolveBody(data));
    });

  const normalizePhone = (raw: string): string =>
    raw.replace(/\D/g, '').slice(-10);

  const readBadges = (): Array<Record<string, unknown>> =>
    JSON.parse(readFileSync(badgesPath, 'utf-8')) as Array<
      Record<string, unknown>
    >;

  const writeBadges = (badges: Array<Record<string, unknown>>): void => {
    writeFileSync(badgesPath, `${JSON.stringify(badges, null, 2)}\n`);
  };

  const json = (
    res: NodeJS.WritableStream & { setHeader: (k: string, v: string) => void },
    body: unknown,
  ) => {
    res.setHeader('Content-Type', 'application/json');
    (res as { end: (s: string) => void }).end(JSON.stringify(body));
  };

  return {
    name: 'iem-badge-data-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = req.url ?? '';
        try {
          const scanMatch = url.match(/^\/s\/(.+)$/);
          if (req.method === 'GET' && scanMatch) {
            const serial = normalizeSerial(scanMatch[1]);
            if (!serial) {
              res.statusCode = 302;
              res.setHeader('Location', '/');
              res.end();
              return;
            }
            const record = buildScanRecord(serial, {
              ip:
                (req.headers['x-forwarded-for'] as string | undefined)
                  ?.split(',')[0]
                  ?.trim() ?? req.socket.remoteAddress,
              userAgent: req.headers['user-agent'],
              cf: null,
            });
            appendFileSync(
              resolve(root, 'scan-log.jsonl'),
              `${JSON.stringify(record)}\n`,
            );
            res.statusCode = 302;
            res.setHeader('Location', `/verify/${serial}`);
            res.end();
            return;
          }

          if (req.method === 'GET' && url.startsWith('/owner/scans')) {
            if (req.headers['x-console-passphrase'] !== readPassphrase()) {
              res.statusCode = 401;
              res.end('unauthorized');
              return;
            }
            const logPath = resolve(root, 'scan-log.jsonl');
            const records = existsSync(logPath)
              ? readFileSync(logPath, 'utf-8')
                  .split('\n')
                  .filter(Boolean)
                  .map((line) => JSON.parse(line) as unknown)
                  .reverse()
              : [];
            json(res, records);
            return;
          }

          if (req.method === 'POST' && url === '/api/console/login') {
            const body = JSON.parse((await readBody(req)) || '{}') as {
              passphrase?: string;
            };
            json(res, { ok: body.passphrase === readPassphrase() });
            return;
          }

          if (
            req.method === 'PUT' &&
            (url === '/api/data/badges' || url === '/api/data/contracts')
          ) {
            if (req.headers['x-console-passphrase'] !== readPassphrase()) {
              res.statusCode = 401;
              res.end('unauthorized');
              return;
            }
            const file = url.endsWith('badges')
              ? 'badges.json'
              : 'contracts.json';
            const body = await readBody(req);
            const parsed: unknown = JSON.parse(body);
            if (!Array.isArray(parsed)) {
              res.statusCode = 400;
              res.end('expected a JSON array');
              return;
            }
            writeFileSync(
              resolve(dataDir, file),
              `${JSON.stringify(parsed, null, 2)}\n`,
            );
            json(res, { ok: true });
            return;
          }

          if (req.method === 'POST' && url === '/api/misplaced/request') {
            const body = JSON.parse((await readBody(req)) || '{}') as {
              phone?: string;
            };
            const key = normalizePhone(body.phone ?? '');
            const badges = readBadges();
            const badge = badges.find(
              (b) =>
                typeof b.phone === 'string' &&
                b.phone !== '' &&
                normalizePhone(b.phone) === key &&
                key !== '',
            );
            if (!badge) {
              json(res, {
                ok: false,
                error: 'No badge is tied to that number.',
              });
              return;
            }
            if (badge.status === 'revoked') {
              json(res, {
                ok: false,
                error: 'The badge tied to that number is already deactivated.',
              });
              return;
            }
            const code = String(Math.floor(100000 + Math.random() * 900000));
            pendingCodes.set(key, {
              code,
              serial: String(badge.serial),
              expiresAt: Date.now() + 10 * 60 * 1000,
            });
            // SIMULATED DELIVERY: no SMS provider is connected in this
            // pre-deploy build, so the code is returned for local testing.
            json(res, { ok: true, simulated: true, devCode: code });
            return;
          }

          if (req.method === 'POST' && url === '/api/misplaced/confirm') {
            const body = JSON.parse((await readBody(req)) || '{}') as {
              phone?: string;
              code?: string;
            };
            const key = normalizePhone(body.phone ?? '');
            const pending = pendingCodes.get(key);
            if (
              !pending ||
              pending.code !== (body.code ?? '').trim() ||
              pending.expiresAt < Date.now()
            ) {
              json(res, {
                ok: false,
                error: 'That code does not match, or it has expired.',
              });
              return;
            }
            const badges = readBadges();
            const badge = badges.find((b) => b.serial === pending.serial);
            if (!badge) {
              json(res, { ok: false, error: 'Badge record not found.' });
              return;
            }
            badge.status = 'revoked';
            badge.revocationReason = 'reported misplaced';
            badge.misplacedReportedAt = new Date().toISOString();
            writeBadges(badges);
            pendingCodes.delete(key);
            json(res, { ok: true, serial: pending.serial });
            return;
          }
        } catch {
          res.statusCode = 500;
          res.end('data api error');
          return;
        }
        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), badgeDataApi()],
});
