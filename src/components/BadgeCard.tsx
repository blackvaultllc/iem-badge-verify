import { VERIFY_PHONE } from '../config';
import type { Badge } from '../types';
import BadgeCodes from './BadgeCodes';

/** Real QR + barcode are built for the owner's badge first, by his order. */
const REAL_CODES_SERIAL = 'SSS-000-001';

/**
 * Printable digital ID card. Matches the approved Agent 000 design language:
 * emblem header, photo slot, name, agent number, role, and a QR placeholder
 * box labeled with the verify URL for this badge's serial. (Real QR codes
 * are generated from the live URL after deployment — see the build note.)
 */
export default function BadgeCard({ badge }: { badge: Badge }) {
  const { scheme } = badge;
  const verifyUrl = `${window.location.origin}/verify/${badge.serial}`;
  const isIem = scheme.name.toLowerCase().includes('i-e-m');

  return (
    <div
      className="badge-card"
      style={{
        background: scheme.background,
        color: scheme.text,
        borderColor: scheme.accent,
      }}
    >
      <div
        className="badge-card-header"
        style={{ borderColor: scheme.accent }}
      >
        {isIem ? (
          <img className="badge-emblem" src="/emblem.png" alt="I-E-M emblem" />
        ) : (
          <div
            className="badge-emblem-fallback"
            style={{ borderColor: scheme.accent, color: scheme.accent }}
            aria-hidden="true"
          >
            ◆
          </div>
        )}
        <div className="badge-company" style={{ color: scheme.accent }}>
          {badge.company}
        </div>
      </div>

      <div className="badge-photo" style={{ borderColor: scheme.accent }}>
        {badge.photoUrl ? (
          <img src={badge.photoUrl} alt={`Photo of ${badge.name}`} />
        ) : (
          <span>PHOTO</span>
        )}
      </div>

      <div className="badge-name">{badge.name}</div>
      <div className="badge-agent" style={{ color: scheme.accent }}>
        AGENT {badge.agentNumber}
      </div>
      <div className="badge-role">{badge.role}</div>
      <div className="badge-serial">Serial {badge.serial}</div>

      {badge.serial === REAL_CODES_SERIAL ? (
        <div className="badge-qr">
          <BadgeCodes serial={badge.serial} verifyUrl={verifyUrl} />
          <div className="badge-qr-caption">{verifyUrl}</div>
        </div>
      ) : (
        <div className="badge-qr">
          <div className="badge-qr-box" style={{ borderColor: scheme.accent }}>
            QR
          </div>
          <div className="badge-qr-caption">
            Scan to verify
            <br />
            {verifyUrl}
          </div>
        </div>
      )}

      <div className="badge-found-line">
        If found, please call {VERIFY_PHONE} · Issued {badge.issuedAt}
      </div>

      {badge.status === 'revoked' && (
        <div className="badge-revoked-stamp">REVOKED</div>
      )}
    </div>
  );
}
