import { useEffect, useState } from 'react';
import { DISCLAIMER, LEGAL_NOTICE, VERIFY_PHONE, isCompanySerial } from '../config';
import { loadBadges, loadContracts } from '../data';
import type { Badge, Contract } from '../types';
import BadgeCodes from '../components/BadgeCodes';

type State =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'found'; badge: Badge; contract: Contract | null }
  | { kind: 'missing' };

export default function Verify({ serial }: { serial: string }) {
  const [state, setState] = useState<State>({ kind: 'loading' });
  const wanted = decodeURIComponent(serial).trim().toUpperCase();

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      loadBadges(),
      loadContracts().catch(() => [] as Contract[]),
    ])
      .then(([badges, contracts]) => {
        if (cancelled) return;
        const badge = badges.find((b) => b.serial.toUpperCase() === wanted);
        if (!badge) {
          setState({ kind: 'missing' });
          return;
        }
        const contract =
          badge.affiliation.type === 'contract' && badge.affiliation.contractId
            ? (contracts.find((c) => c.id === badge.affiliation.contractId) ??
              null)
            : null;
        setState({ kind: 'found', badge, contract });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setState({
          kind: 'error',
          message: err instanceof Error ? err.message : 'Load failed.',
        });
      });
    return () => {
      cancelled = true;
    };
  }, [wanted]);

  return (
    <main className="page">
      <header className="site-header">
        <img className="site-emblem" src="/emblem.png" alt="I-E-M emblem" />
        <h1>Badge Verification</h1>
        <p className="site-sub">I-E-M / Silent Security Store</p>
      </header>

      {state.kind === 'loading' && <p>Checking serial {wanted}…</p>}

      {state.kind === 'error' && (
        <div className="notice notice-error">
          Verification is unavailable right now: {state.message}
        </div>
      )}

      {state.kind === 'missing' && (
        <div className="verify-result verify-invalid">
          <div className="verify-status">NOT VERIFIED</div>
          <p>
            This badge is <strong>NOT verified</strong> — serial{' '}
            <strong>{wanted}</strong> not found in the system.
          </p>
          <p>
            Do not rely on this badge. To report it or ask about a badge, call{' '}
            <a href={`tel:${VERIFY_PHONE.replace(/-/g, '')}`}>
              {VERIFY_PHONE}
            </a>
            .
          </p>
        </div>
      )}

      {state.kind === 'found' && state.badge.status === 'revoked' && (
        <div className="verify-result verify-invalid">
          <div className="verify-status">REVOKED — NOT VALID</div>
          <p>
            Serial <strong>{state.badge.serial}</strong> was issued to{' '}
            {state.badge.name} ({state.badge.company}) and has been{' '}
            <strong>revoked</strong>. This badge is not valid.
          </p>
          {state.badge.revocationReason === 'reported misplaced' && (
            <p>
              Deactivated: reported misplaced by the holder
              {state.badge.misplacedReportedAt
                ? ` on ${new Date(state.badge.misplacedReportedAt).toLocaleString()}`
                : ''}
              .
            </p>
          )}
          <p>
            Questions: call{' '}
            <a href={`tel:${VERIFY_PHONE.replace(/-/g, '')}`}>
              {VERIFY_PHONE}
            </a>
            .
          </p>
        </div>
      )}

      {state.kind === 'found' && state.badge.status === 'active' && (
        <div className="verify-result verify-valid">
          <p className="verify-legal-notice">{LEGAL_NOTICE}</p>
          <div className="verify-badge-head">
            <div className="verify-photo">
              {state.badge.photoUrl ? (
                <img
                  src={state.badge.photoUrl}
                  alt={`Photo of ${state.badge.name}`}
                />
              ) : (
                <span>PHOTO</span>
              )}
            </div>
            <div>
              <div className="verify-name">{state.badge.name}</div>
              <div className="verify-role">
                AGENT {state.badge.agentNumber} · {state.badge.role}
              </div>
              <div className="verify-company">{state.badge.company}</div>
              <div className="verify-serial">Serial {state.badge.serial}</div>
              <div className="verify-status verify-status-active">ACTIVE</div>
            </div>
          </div>

          {state.badge.badgeImage && (
            <div className="verify-badge-card">
              <img
                className="verify-badge-image"
                src={state.badge.badgeImage}
                alt={`The badge card carried by ${state.badge.name}`}
              />
              <p className="verify-badge-caption">
                This agent's badge — compare it with the card in front of
                you.
              </p>
            </div>
          )}

          {state.badge.assignments && state.badge.assignments.length > 0 && (
            <div className="verify-projects">
              <h2>Active duty & assignments</h2>
              <ul>
                {state.badge.assignments.map((a) => (
                  <li key={a.role + (a.organization ?? '')}>
                    {a.role}
                    {a.organization && <> — {a.organization}</>}{' '}
                    — <span className="verify-site-status">{a.status}</span>
                    {a.note && <div className="verify-note">{a.note}</div>}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {state.contract && (
            <div className="verify-projects">
              <h2>Contract authorization</h2>
              <ul>
                <li>
                  {state.contract.property} — {state.contract.client}{' '}
                  — <span className="verify-site-status">{state.contract.status}</span>
                  <div className="verify-note">
                    {state.contract.services} · {state.contract.location}
                  </div>
                </li>
              </ul>
            </div>
          )}

          {state.badge.documents && state.badge.documents.length > 0 && (
            <div className="verify-projects">
              <h2>Documents on file</h2>
              {state.badge.documents.map((d) => (
                <div className="verify-badge-card" key={d.image}>
                  {d.file ? (
                    <a href={d.file} target="_blank" rel="noreferrer">
                      <img
                        className="verify-badge-image verify-document-image"
                        src={d.image}
                        alt={d.label}
                      />
                    </a>
                  ) : (
                    <img
                      className="verify-badge-image verify-document-image"
                      src={d.image}
                      alt={d.label}
                    />
                  )}
                  <p className="verify-badge-caption">{d.label}</p>
                  {d.note && <p className="verify-note">{d.note}</p>}
                </div>
              ))}
            </div>
          )}

          {isCompanySerial(state.badge.serial) && (
            <div className="verify-projects">
              <h2>Badge codes</h2>
              <BadgeCodes
                serial={state.badge.serial}
                verifyUrl={`${window.location.origin}/verify/${state.badge.serial}`}
                trackedUrl={`${window.location.origin}/s/${state.badge.serial}`}
              />
            </div>
          )}

          {state.badge.projects.filter((p) => p.status === 'active').length >
            0 && (
            <div className="verify-projects">
              <h2>Active projects</h2>
              <ul>
                {state.badge.projects
                  .filter((p) => p.status === 'active')
                  .map((p) => (
                    <li key={p.title}>
                      {p.title}
                      {p.note && <div className="verify-note">{p.note}</div>}
                    </li>
                  ))}
              </ul>
            </div>
          )}

          {state.badge.credentials && state.badge.credentials.length > 0 && (
            <div className="verify-projects">
              <h2>Credentials</h2>
              <ul>
                {state.badge.credentials.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>
          )}

          {state.badge.experience && state.badge.experience.length > 0 && (
            <div className="verify-projects">
              <h2>Experience</h2>
              <ul>
                {state.badge.experience.map((e) => (
                  <li key={e.role + (e.organization ?? '')}>
                    {e.role}
                    {e.organization && <> — {e.organization}</>}
                    {e.note && <div className="verify-note">{e.note}</div>}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {state.badge.websites && state.badge.websites.length > 0 && (
            <div className="verify-projects">
              <h2>Websites</h2>
              <ul>
                {state.badge.websites.map((w) => (
                  <li key={w.name}>
                    {w.url ? (
                      <a href={w.url} target="_blank" rel="noreferrer">
                        {w.name}
                      </a>
                    ) : (
                      w.name
                    )}{' '}
                    — <span className="verify-site-status">{w.status}</span>
                    {w.note && <div className="verify-note">{w.note}</div>}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {state.badge.contacts && state.badge.contacts.length > 0 && (
            <div className="verify-projects">
              <h2>Network & Contacts</h2>
              <ul>
                {state.badge.contacts.map((c) => (
                  <li key={c.role + (c.name ?? '')}>
                    {c.name ? (
                      <>
                        {c.name} — {c.role}
                      </>
                    ) : (
                      c.role
                    )}
                    {c.organization && (
                      <div className="verify-note">{c.organization}</div>
                    )}
                    {c.note && <div className="verify-note">{c.note}</div>}
                  </li>
                ))}
              </ul>
              {state.badge.contactsNote && (
                <p className="verify-note">{state.badge.contactsNote}</p>
              )}
            </div>
          )}

          <p className="verify-phone">
            Verify by phone:{' '}
            <a href={`tel:${VERIFY_PHONE.replace(/-/g, '')}`}>
              {VERIFY_PHONE}
            </a>
          </p>
          <p className="verify-disclaimer">{DISCLAIMER}</p>
        </div>
      )}

      <footer className="site-footer">
        <a href="/">← Verify another badge</a>
      </footer>
    </main>
  );
}
