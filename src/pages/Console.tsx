import { useEffect, useState } from 'react';
import BadgeCard from '../components/BadgeCard';
import {
  consoleLogin,
  loadBadges,
  loadContracts,
  nextSerial,
  saveData,
  slugify,
} from '../data';
import { IEM_SCHEME, type Badge, type Contract } from '../types';

const GATE_NOTICE =
  'Light gate: this console is protected by a shared passphrase held in a local config file (console.config.json), for the pre-deploy build only. It is NOT real security and must be replaced with a proper owner login before this site is deployed publicly. The console also only works while the local dev server (npm run dev) is running.';

export default function Console() {
  const [passphrase, setPassphrase] = useState(
    () => sessionStorage.getItem('iem-console-pass') ?? '',
  );
  const [authed, setAuthed] = useState(
    () => sessionStorage.getItem('iem-console-auth') === '1',
  );
  const [loginError, setLoginError] = useState('');

  const [contracts, setContracts] = useState<Contract[]>([]);
  const [badges, setBadges] = useState<Badge[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [status, setStatus] = useState('');
  const [printBadge, setPrintBadge] = useState<Badge | null>(null);
  const [justIssued, setJustIssued] = useState<Badge | null>(null);

  // Issue-badge form state
  const [fName, setFName] = useState('');
  const [fRole, setFRole] = useState('');
  const [fCompany, setFCompany] = useState('I-E-M');
  const [fAffiliation, setFAffiliation] = useState<string>('iem');
  const [fAgent, setFAgent] = useState('');
  const [fPhone, setFPhone] = useState('');
  const [fSchemeMode, setFSchemeMode] = useState<'iem' | 'custom'>('iem');
  const [fSchemeName, setFSchemeName] = useState('Client Colors');
  const [fBg, setFBg] = useState('#101418');
  const [fAccent, setFAccent] = useState('#7fb2d9');
  const [fText, setFText] = useState('#ffffff');
  const [fProject, setFProject] = useState('');
  const [fProjectNote, setFProjectNote] = useState('');

  useEffect(() => {
    if (!authed) return;
    Promise.all([loadContracts(), loadBadges()])
      .then(([c, b]) => {
        setContracts(c);
        setBadges(b);
        setLoaded(true);
      })
      .catch(() => setStatus('Could not load data files.'));
  }, [authed]);

  const login = async () => {
    setLoginError('');
    try {
      const ok = await consoleLogin(passphrase);
      if (ok) {
        sessionStorage.setItem('iem-console-auth', '1');
        sessionStorage.setItem('iem-console-pass', passphrase);
        setAuthed(true);
      } else {
        setLoginError('Passphrase not recognized.');
      }
    } catch {
      setLoginError(
        'Console API unreachable — the console only works while the local dev server (npm run dev) is running.',
      );
    }
  };

  const persistContracts = async (next: Contract[]) => {
    await saveData('contracts', next, passphrase);
    setContracts(next);
  };

  const persistBadges = async (next: Badge[]) => {
    await saveData('badges', next, passphrase);
    setBadges(next);
  };

  const saveContracts = async () => {
    try {
      await persistContracts(contracts);
      setStatus('Contracts saved.');
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Save failed.');
    }
  };

  const updateContract = (id: string, patch: Partial<Contract>) => {
    setContracts((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    );
  };

  const addContract = () => {
    const base: Contract = {
      id: slugify(`contract-${contracts.length + 1}`),
      property: 'New Property',
      client: 'Client Name',
      location: '',
      services: '',
      status: 'ACTIVE',
    };
    setContracts((prev) => [
      ...prev,
      { ...base, id: `${base.id}-${prev.length + 1}` },
    ]);
  };

  const removeContract = (id: string) => {
    setContracts((prev) => prev.filter((c) => c.id !== id));
  };

  const onAffiliationChange = (value: string) => {
    setFAffiliation(value);
    if (value === 'iem') {
      setFCompany('I-E-M');
    } else {
      const contract = contracts.find((c) => c.id === value);
      if (contract) setFCompany(contract.client);
    }
  };

  const issueBadge = async () => {
    if (!fName.trim() || !fRole.trim()) {
      setStatus('Enter at least a name and a role to issue a badge.');
      return;
    }
    const { serial, agentNumber } = nextSerial(badges, fAgent);
    const badge: Badge = {
      serial,
      agentNumber,
      name: fName.trim(),
      role: fRole.trim(),
      company: fCompany.trim() || 'I-E-M',
      affiliation:
        fAffiliation === 'iem'
          ? { type: 'iem' }
          : { type: 'contract', contractId: fAffiliation },
      scheme:
        fSchemeMode === 'iem'
          ? IEM_SCHEME
          : {
              name: fSchemeName.trim() || 'Client Colors',
              background: fBg,
              accent: fAccent,
              text: fText,
            },
      projects: fProject.trim()
        ? [
            {
              title: fProject.trim(),
              note: fProjectNote.trim() || undefined,
              status: 'active' as const,
            },
          ]
        : [],
      status: 'active',
      photoUrl: null,
      phone: fPhone.trim(),
      issuedAt: new Date().toISOString().slice(0, 10),
    };
    try {
      await persistBadges([...badges, badge]);
      setJustIssued(badge);
      setPrintBadge(badge);
      setStatus(`Badge issued: ${badge.serial} for ${badge.name}.`);
      setFName('');
      setFRole('');
      setFAgent('');
      setFPhone('');
      setFProject('');
      setFProjectNote('');
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Issue failed.');
    }
  };

  /** Issue a replacement for a revoked badge: same holder details and agent
   *  number, brand-new serial. The old serial stays revoked forever. */
  const issueReplacement = async (old: Badge) => {
    const { serial, agentNumber } = nextSerial(badges, old.agentNumber);
    const badge: Badge = {
      ...old,
      serial,
      agentNumber,
      status: 'active',
      revocationReason: undefined,
      misplacedReportedAt: undefined,
      issuedAt: new Date().toISOString().slice(0, 10),
    };
    try {
      await persistBadges([...badges, badge]);
      setJustIssued(badge);
      setPrintBadge(badge);
      setStatus(
        `Replacement issued: ${badge.serial} replaces revoked ${old.serial}.`,
      );
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Replacement failed.');
    }
  };

  const toggleRevoked = async (serial: string) => {
    const next = badges.map((b) =>
      b.serial === serial
        ? { ...b, status: b.status === 'active' ? ('revoked' as const) : ('active' as const) }
        : b,
    );
    try {
      await persistBadges(next);
      setStatus(`Badge ${serial} updated.`);
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Update failed.');
    }
  };

  if (!authed) {
    return (
      <main className="page">
        <header className="site-header">
          <h1>Owner Console</h1>
          <p className="site-sub">I-E-M Badge Service — owner only</p>
        </header>
        <div className="notice notice-warn">{GATE_NOTICE}</div>
        <div className="verify-form">
          <label htmlFor="passphrase">Console passphrase</label>
          <div className="verify-row">
            <input
              id="passphrase"
              type="password"
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void login();
              }}
            />
            <button type="button" onClick={() => void login()}>
              Enter
            </button>
          </div>
          {loginError && <p className="form-error">{loginError}</p>}
        </div>
        <p className="site-footer">
          Holder lost a badge?{' '}
          <a href="/misplaced">Misplaced your badge? Click here.</a>
        </p>
      </main>
    );
  }

  return (
    <main className="page page-wide">
      <header className="site-header">
        <h1>Owner Console</h1>
        <p className="site-sub">Contracts · Issue badges · Revoke badges</p>
      </header>
      <div className="notice notice-warn no-print">{GATE_NOTICE}</div>
      {status && <div className="notice no-print">{status}</div>}
      {!loaded && <p>Loading data…</p>}

      {loaded && (
        <>
          <section className="console-section no-print">
            <h2>Contracts</h2>
            {contracts.map((c) => (
              <div className="contract-card" key={c.id}>
                <div className="grid-2">
                  <label>
                    Property
                    <input
                      value={c.property}
                      onChange={(e) =>
                        updateContract(c.id, { property: e.target.value })
                      }
                    />
                  </label>
                  <label>
                    Client
                    <input
                      value={c.client}
                      onChange={(e) =>
                        updateContract(c.id, { client: e.target.value })
                      }
                    />
                  </label>
                  <label>
                    Location
                    <input
                      value={c.location}
                      onChange={(e) =>
                        updateContract(c.id, { location: e.target.value })
                      }
                    />
                  </label>
                  <label>
                    Status
                    <input
                      value={c.status}
                      onChange={(e) =>
                        updateContract(c.id, { status: e.target.value })
                      }
                    />
                  </label>
                </div>
                <label>
                  Services
                  <input
                    value={c.services}
                    onChange={(e) =>
                      updateContract(c.id, { services: e.target.value })
                    }
                  />
                </label>
                <div className="row-actions">
                  <span className="muted">id: {c.id}</span>
                  <button type="button" onClick={() => removeContract(c.id)}>
                    Remove
                  </button>
                </div>
              </div>
            ))}
            <div className="row-actions">
              <button type="button" onClick={addContract}>
                Add contract
              </button>
              <button type="button" onClick={() => void saveContracts()}>
                Save contracts
              </button>
            </div>
          </section>

          <section className="console-section no-print">
            <h2>Issue a badge</h2>
            <div className="grid-2">
              <label>
                Full name
                <input
                  value={fName}
                  onChange={(e) => setFName(e.target.value)}
                />
              </label>
              <label>
                Role
                <input
                  value={fRole}
                  onChange={(e) => setFRole(e.target.value)}
                />
              </label>
              <label>
                Issued under
                <select
                  value={fAffiliation}
                  onChange={(e) => onAffiliationChange(e.target.value)}
                >
                  <option value="iem">I-E-M (direct)</option>
                  {contracts.map((c) => (
                    <option key={c.id} value={c.id}>
                      Contract: {c.property} ({c.client})
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Company shown on badge
                <input
                  value={fCompany}
                  onChange={(e) => setFCompany(e.target.value)}
                />
              </label>
              <label>
                Agent number (blank = next available)
                <input
                  value={fAgent}
                  onChange={(e) => setFAgent(e.target.value)}
                  placeholder="e.g. 012"
                />
              </label>
              <label>
                Phone (for misplaced-badge deactivation)
                <input
                  value={fPhone}
                  onChange={(e) => setFPhone(e.target.value)}
                  placeholder="e.g. 251-394-2784"
                />
              </label>
              <label>
                Color scheme
                <select
                  value={fSchemeMode}
                  onChange={(e) =>
                    setFSchemeMode(e.target.value as 'iem' | 'custom')
                  }
                >
                  <option value="iem">I-E-M Gold/Black (default)</option>
                  <option value="custom">Client colors (custom)</option>
                </select>
              </label>
            </div>
            {fSchemeMode === 'custom' && (
              <div className="grid-2">
                <label>
                  Scheme name
                  <input
                    value={fSchemeName}
                    onChange={(e) => setFSchemeName(e.target.value)}
                  />
                </label>
                <label>
                  Background
                  <input
                    type="color"
                    value={fBg}
                    onChange={(e) => setFBg(e.target.value)}
                  />
                </label>
                <label>
                  Accent
                  <input
                    type="color"
                    value={fAccent}
                    onChange={(e) => setFAccent(e.target.value)}
                  />
                </label>
                <label>
                  Text
                  <input
                    type="color"
                    value={fText}
                    onChange={(e) => setFText(e.target.value)}
                  />
                </label>
              </div>
            )}
            <div className="grid-2">
              <label>
                Active project (optional)
                <input
                  value={fProject}
                  onChange={(e) => setFProject(e.target.value)}
                  placeholder="Shown on the public verify page"
                />
              </label>
              <label>
                Project note (optional)
                <input
                  value={fProjectNote}
                  onChange={(e) => setFProjectNote(e.target.value)}
                />
              </label>
            </div>
            <button type="button" onClick={() => void issueBadge()}>
              Issue badge &amp; assign serial
            </button>
            {justIssued && (
              <p>
                Issued <strong>{justIssued.serial}</strong> — the printable
                card is shown below, ready to print or save as PDF.
              </p>
            )}
          </section>

          <section className="console-section no-print">
            <h2>All badges</h2>
            <table className="badge-table">
              <thead>
                <tr>
                  <th>Serial</th>
                  <th>Name</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {badges.map((b) => (
                  <tr key={b.serial}>
                    <td>{b.serial}</td>
                    <td>{b.name}</td>
                    <td>{b.role}</td>
                    <td>
                      {b.status.toUpperCase()}
                      {b.misplacedReportedAt && (
                        <div className="flag">
                          ⚑ Reported misplaced
                          <br />
                          {new Date(b.misplacedReportedAt).toLocaleString()}
                        </div>
                      )}
                    </td>
                    <td className="row-actions">
                      <a href={`/verify/${b.serial}`}>Verify page</a>
                      <button type="button" onClick={() => setPrintBadge(b)}>
                        Print card
                      </button>
                      <button
                        type="button"
                        onClick={() => void toggleRevoked(b.serial)}
                      >
                        {b.status === 'active' ? 'Revoke' : 'Reactivate'}
                      </button>
                      {b.status === 'revoked' && (
                        <button
                          type="button"
                          onClick={() => void issueReplacement(b)}
                        >
                          Issue replacement
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {printBadge && (
            <section className="console-section">
              <h2 className="no-print">
                Printable card — {printBadge.serial}
              </h2>
              <div className="badge-print">
                <BadgeCard badge={printBadge} />
              </div>
              <div className="row-actions no-print">
                <button type="button" onClick={() => window.print()}>
                  Print / Save as PDF
                </button>
                <button type="button" onClick={() => setPrintBadge(null)}>
                  Close
                </button>
              </div>
              <p className="muted no-print">
                Physical (hard) IDs: print this card, or send the design to
                your card printer of choice. The QR box is a placeholder —
                real QR codes are generated from the live verify URL after
                deployment.
              </p>
            </section>
          )}
        </>
      )}
    </main>
  );
}
