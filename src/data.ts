import type { Badge, Contract } from './types';

export async function loadBadges(): Promise<Badge[]> {
  const res = await fetch('/data/badges.json', { cache: 'no-store' });
  if (!res.ok) throw new Error('Could not load badge records.');
  return (await res.json()) as Badge[];
}

export async function loadContracts(): Promise<Contract[]> {
  const res = await fetch('/data/contracts.json', { cache: 'no-store' });
  if (!res.ok) throw new Error('Could not load contract records.');
  return (await res.json()) as Contract[];
}

/** Console login check — handled by the local dev-server API only. */
export async function consoleLogin(passphrase: string): Promise<boolean> {
  const res = await fetch('/api/console/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passphrase }),
  });
  if (!res.ok) return false;
  const body = (await res.json()) as { ok?: boolean };
  return body.ok === true;
}

export type MisplacedRequestResult =
  | { ok: true; simulated: boolean; devCode: string }
  | { ok: false; error: string };

export type MisplacedConfirmResult =
  | { ok: true; serial: string }
  | { ok: false; error: string };

/**
 * "Misplaced your badge?" flow — handled by the local dev-server API only.
 * Code delivery is SIMULATED in this pre-deploy build (no SMS provider is
 * connected), so the request result carries the code for local testing.
 */
export async function requestMisplacedCode(
  phone: string,
): Promise<MisplacedRequestResult> {
  const res = await fetch('/api/misplaced/request', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone }),
  });
  return (await res.json()) as MisplacedRequestResult;
}

export async function confirmMisplacedCode(
  phone: string,
  code: string,
): Promise<MisplacedConfirmResult> {
  const res = await fetch('/api/misplaced/confirm', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone, code }),
  });
  return (await res.json()) as MisplacedConfirmResult;
}

/** Console write-back — handled by the local dev-server API only. */
export async function saveData(
  kind: 'badges' | 'contracts',
  data: Badge[] | Contract[],
  passphrase: string,
): Promise<void> {
  const res = await fetch(`/api/data/${kind}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'x-console-passphrase': passphrase,
    },
    body: JSON.stringify(data, null, 2),
  });
  if (!res.ok) throw new Error(`Save failed (${res.status}).`);
}

/**
 * Serial format: SSS-<agent number, 3 digits>-<issue number, 3 digits>.
 * If no agent number is given, the next unused agent number is assigned.
 * The issue number counts every badge ever issued to that agent number,
 * including revoked ones, so serials are never reused.
 */
export function nextSerial(
  badges: Badge[],
  agentInput: string,
): { serial: string; agentNumber: string } {
  let agent = agentInput.trim();
  if (!agent) {
    const used = badges
      .map((b) => parseInt(b.agentNumber, 10))
      .filter((n) => !Number.isNaN(n));
    agent = String((used.length ? Math.max(...used) : 0) + 1);
  }
  const agentNumber = agent.padStart(3, '0');
  const issue = String(
    badges.filter((b) => b.agentNumber === agentNumber).length + 1,
  ).padStart(3, '0');
  return { serial: `SSS-${agentNumber}-${issue}`, agentNumber };
}

export function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'contract'
  );
}
