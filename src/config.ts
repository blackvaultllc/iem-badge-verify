/** Public verification contact, shown on every verify page. */
export const VERIFY_PHONE = '251-394-2784';

/**
 * The owner's company badges (I-E-M / Silent Security Store). By his
 * order (2026-11-28) every company badge carries TWO QR codes: the main
 * QR to its verification page, and a second "sub" QR that lands on the
 * same page through the tracked route /s/<serial>, which logs the scan
 * (time, badge, rough location from IP, device — data only).
 * Other companies' badges (Maddox, Bellwood Haven) are NOT in this set
 * and keep the plain placeholder.
 */
export const COMPANY_SERIALS: ReadonlySet<string> = new Set([
  'SSS-000-001',
  'SSS-001-001',
  'SSS-007-001',
  'SSS-011-001',
  'SSS-CON-001',
]);

export const isCompanySerial = (serial: string): boolean =>
  COMPANY_SERIALS.has(serial.toUpperCase());

/**
 * Legal notice shown at the TOP of every active scan profile, in large
 * red letters (owner's order, 2026-11-30): anyone who scans an agent's
 * code is on notice that the scanning device and the interaction are
 * recorded and submitted to the corporation's attorneys.
 */
export const LEGAL_NOTICE =
  'LEGAL NOTICE: You have scanned this QR code for an agent of this company. The device you used to scan will be recorded, and this conversation and interaction will be recorded and submitted to our attorneys at the corporation.';

export const DISCLAIMER =
  'This badge identifies the holder as acting within the named company, for the active projects listed on this page only. If the holder is not on a listed project, or this page does not show ACTIVE, do not rely on the badge — call the number above to verify.';
