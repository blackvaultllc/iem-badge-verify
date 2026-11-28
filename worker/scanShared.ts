/**
 * Shared scan-record logic for the tracked badge route (`/s/<serial>`).
 *
 * Used by the Cloudflare Worker (worker/index.ts) and by the Vite dev
 * server (vite.config.ts) so both build the exact same record shape:
 *
 *   { t, serial, ip, geo, device, ua }
 *
 * Data only — never names. `geo` is the rough location Cloudflare derives
 * from the scanning IP (request.cf); when it is absent the record says
 * "unknown" rather than guessing.
 */

export interface ScanRecord {
  /** ISO timestamp of the scan. */
  t: string;
  /** Badge serial that was scanned (upper-case). */
  serial: string;
  /** Scanning IP as seen by the edge/server. "unknown" when absent. */
  ip: string;
  /** Rough location from the IP: "City, Region, Country" or "unknown". */
  geo: string;
  /** Plain device label parsed from the user agent. */
  device: string;
  /** Raw user agent, truncated. Kept for the owner's own review only. */
  ua: string;
}

/** Serials are short codes like SSS-000-001 / SSS-CON-001 / MADDOX-001. */
export function normalizeSerial(raw: string): string | null {
  const serial = decodeURIComponent(raw).trim().toUpperCase();
  return /^[A-Z0-9][A-Z0-9-]{2,31}$/.test(serial) ? serial : null;
}

/** Parse a user-agent string into a plain device label. Data, not identity. */
export function parseDevice(ua: string): string {
  const s = ua || '';
  if (!s) return 'unknown device';
  const bot = /bot|crawler|spider|preview|scanner/i.test(s);
  let base: string;
  if (/iPhone/i.test(s)) base = 'iPhone';
  else if (/iPad/i.test(s)) base = 'iPad';
  else if (/Android/i.test(s)) {
    const model = s.match(/Android[^;]*;\s*([^;)]+)\)/i)?.[1]?.trim();
    base = model ? `Android (${model})` : 'Android phone/tablet';
  } else if (/Windows NT/i.test(s)) base = 'Windows computer';
  else if (/Macintosh|Mac OS X/i.test(s)) base = 'Mac computer';
  else if (/Linux/i.test(s)) base = 'Linux computer';
  else base = 'unknown device';
  const browser = /Edg\//i.test(s)
    ? 'Edge'
    : /OPR\/|Opera/i.test(s)
      ? 'Opera'
      : /SamsungBrowser/i.test(s)
        ? 'Samsung Browser'
        : /CriOS|Chrome/i.test(s)
          ? 'Chrome'
          : /FxiOS|Firefox/i.test(s)
            ? 'Firefox'
            : /Safari/i.test(s)
              ? 'Safari'
              : null;
  return bot ? `${base} (automated)` : browser ? `${base} · ${browser}` : base;
}

export interface ScanSource {
  ip?: string | null;
  userAgent?: string | null;
  cf?: {
    city?: string;
    region?: string;
    country?: string;
  } | null;
}

export function buildScanRecord(serial: string, src: ScanSource): ScanRecord {
  const parts = [src.cf?.city, src.cf?.region, src.cf?.country].filter(
    (p): p is string => typeof p === 'string' && p.length > 0,
  );
  const ua = (src.userAgent ?? '').slice(0, 300);
  return {
    t: new Date().toISOString(),
    serial,
    ip: src.ip && src.ip.length > 0 ? src.ip : 'unknown',
    geo: parts.length > 0 ? parts.join(', ') : 'unknown',
    device: parseDevice(ua),
    ua,
  };
}
