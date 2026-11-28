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
  'SSS-015-001',
  'SSS-CON-001',
]);

export const isCompanySerial = (serial: string): boolean =>
  COMPANY_SERIALS.has(serial.toUpperCase());

export const DISCLAIMER =
  'This badge identifies the holder as acting within the named company, for the active projects listed on this page only. If the holder is not on a listed project, or this page does not show ACTIVE, do not rely on the badge — call the number above to verify.';
