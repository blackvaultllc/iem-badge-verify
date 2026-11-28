import { VERIFY_PHONE, isCompanySerial } from '../config';
import type { Badge } from '../types';
import BadgeCodes from './BadgeCodes';

/**
 * Printable digital ID card. Matches the approved Agent 000 design language:
 * emblem header, photo slot, name, agent number, role, and the badge's
 * codes. Company badges carry TWO real QR codes (main verify + tracked
 * sub code) and the Code 128 barcode, by the owner's order of 2026-11-28;
 * other companies' badges keep the placeholder box.
 */
export default function BadgeCard({ badge }: { badge: Badge }) {
  const { scheme } = badge;
  const verifyUrl = `${window.location.origin}/verify/${badge.serial}`;
  const trackedUrl = `${window.location.origin}/s/${badge.serial}`;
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

      {isCompanySerial(badge.serial) ? (
        <div className="badge-qr">
          <BadgeCodes
            serial={badge.serial}
            verifyUrl={verifyUrl}
            trackedUrl={trackedUrl}
          />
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
