# I-E-M Badge Verification Service

Standalone site for the I-E-M / Silent Security Store badge system.

- **Public verification** — `/verify/<serial>` shows whether a badge is
  ACTIVE, who it belongs to, and the active projects the holder is cleared
  for. Unknown serials show NOT VERIFIED; revoked serials show REVOKED.
- **Home** — `/` explains the service and takes a serial number.
- **Misplaced badge** — `/misplaced` lets a holder deactivate a lost badge
  with a one-time code sent to the phone on file, before any sign-in.
  (Code delivery is simulated in this pre-deploy build — no SMS provider
  is connected yet.)
- **Owner console** — `/console` (owner only) manages contracts, issues
  digital ID badges with sequential serials, prints badge cards, and revokes
  badges.
- **Tracked sub-code scans** — every I-E-M company badge (SSS-000-001,
  SSS-001-001, SSS-007-001, SSS-011-001, SSS-015-001, SSS-CON-001) carries
  a second QR that opens `/s/<serial>`: the scan is logged (time, badge,
  rough location from the scanning IP, device — data only, no names) and
  the scanner is redirected to the same verification page. The main QR
  goes straight to `/verify/<serial>` as before. Other companies' badges
  do not carry the sub code.
- **Owner scan log** — `/owner/scans` (owner only, never public). On the
  deployed Worker it is gated by the `OWNER_KEY` secret and reads the
  `SCAN_LOG` KV namespace; in the dev server it is gated by the console
  passphrase and reads `scan-log.jsonl`.

## Deploy (Worker)

The live site is a Cloudflare Worker (`iem-badge-verify`) serving the
static build from `dist/` plus the scan routes in `worker/index.ts`.
See `wrangler.toml` for the one-time setup (KV namespace + OWNER_KEY
secret) and deploy steps. The scan routes only exist once the Worker is
deployed; the static site alone cannot log scans.

## Run it locally

```bash
npm install
npm run dev        # site + console at http://localhost:5173
npm run build      # typecheck + production build into dist/
npm run preview    # serve the production build (public pages only)
```

## Data

Badge and contract records are plain JSON in `public/data/`
(`badges.json`, `contracts.json`) — edit them directly or through the
console. The console writes them back through a small dev-server-only API
(see `vite.config.ts`); writes do not work in a static deployment.

## Console gate — read this

The console passphrase lives in `console.config.json` in the project root
(it is read by the dev server only and never bundled into the site). This
is a **light gate for the local pre-deploy build only — it is not real
authentication.** Replace it with a proper owner login before any public
deployment.

See the build note in `~/workspace/your_files/iem-corporate/` for the full
record, limits, and what remains before deployment.
