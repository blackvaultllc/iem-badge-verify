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
