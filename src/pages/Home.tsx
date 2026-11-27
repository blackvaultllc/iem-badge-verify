import { useState } from 'react';

export default function Home({ navigate }: { navigate: (path: string) => void }) {
  const [serial, setSerial] = useState('');

  const go = () => {
    const cleaned = serial.trim().toUpperCase();
    if (cleaned) navigate(`/verify/${encodeURIComponent(cleaned)}`);
  };

  return (
    <main className="page">
      <header className="site-header">
        <img className="site-emblem" src="/emblem.png" alt="I-E-M emblem" />
        <h1>I-E-M Badge Verification</h1>
        <p className="site-sub">Silent Security Store · Property Services and Technology</p>
      </header>

      <p className="lede">
        This is the official badge verification service of I-E-M / Silent
        Security Store. Every badge we issue carries a serial number and a QR
        code that points to this service. Enter a serial below — or scan the
        badge — to confirm the holder is active and see the projects they are
        cleared for.
      </p>

      <div className="verify-form">
        <label htmlFor="serial">Badge serial number</label>
        <div className="verify-row">
          <input
            id="serial"
            type="text"
            placeholder="e.g. SSS-000-001"
            value={serial}
            onChange={(e) => setSerial(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') go();
            }}
          />
          <button type="button" onClick={go}>
            Verify
          </button>
        </div>
      </div>

      <div className="misplaced-box">
        <p>Lost or misplaced a badge? Deactivate it right away — no sign-in needed.</p>
        <button type="button" onClick={() => navigate('/misplaced')}>
          Misplaced your badge? Click here.
        </button>
      </div>

      <footer className="site-footer">
        Owner console: <a href="/console">/console</a> (owner only)
      </footer>
    </main>
  );
}
