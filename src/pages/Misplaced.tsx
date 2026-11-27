import { useState } from 'react';
import { confirmMisplacedCode, requestMisplacedCode } from '../data';

const SIM_NOTICE =
  'Pre-deploy simulation: text messaging is not connected yet, so no SMS is actually sent. For local testing, your one-time code is shown on this screen. In the live system the code is texted to the phone number on file — and entering it deactivates the badge immediately, before any sign-in.';

export default function Misplaced() {
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'phone' | 'code' | 'done'>('phone');
  const [devCode, setDevCode] = useState('');
  const [serial, setSerial] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const request = async () => {
    setError('');
    setBusy(true);
    try {
      const result = await requestMisplacedCode(phone);
      if (result.ok) {
        setDevCode(result.devCode);
        setStep('code');
      } else {
        setError(result.error);
      }
    } catch {
      setError(
        'This flow needs the live badge service. If the badge is urgent, call the number on the badge.',
      );
    } finally {
      setBusy(false);
    }
  };

  const confirm = async () => {
    setError('');
    setBusy(true);
    try {
      const result = await confirmMisplacedCode(phone, code);
      if (result.ok) {
        setSerial(result.serial);
        setStep('done');
      } else {
        setError(result.error);
      }
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="page">
      <header className="site-header">
        <img className="site-emblem" src="/emblem.png" alt="I-E-M emblem" />
        <h1>Misplaced Your Badge?</h1>
        <p className="site-sub">Deactivate it now — no sign-in needed</p>
      </header>

      <p className="lede">
        If your badge is lost or misplaced, deactivate it right away so nobody
        can use it. Enter the phone number tied to your badge, confirm with
        the one-time code, and the badge is switched off immediately.
      </p>

      <div className="notice notice-warn">{SIM_NOTICE}</div>

      {step === 'phone' && (
        <div className="verify-form">
          <label htmlFor="phone">Phone number on your badge record</label>
          <div className="verify-row">
            <input
              id="phone"
              type="tel"
              placeholder="e.g. 251-394-2784"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void request();
              }}
            />
            <button type="button" disabled={busy} onClick={() => void request()}>
              Send code
            </button>
          </div>
          {error && <p className="form-error">{error}</p>}
        </div>
      )}

      {step === 'code' && (
        <div className="verify-form">
          <div className="notice">
            Simulated delivery — your one-time code is: <strong>{devCode}</strong>
          </div>
          <label htmlFor="code">One-time code</label>
          <div className="verify-row">
            <input
              id="code"
              type="text"
              inputMode="numeric"
              placeholder="6-digit code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void confirm();
              }}
            />
            <button type="button" disabled={busy} onClick={() => void confirm()}>
              Deactivate my badge
            </button>
          </div>
          {error && <p className="form-error">{error}</p>}
        </div>
      )}

      {step === 'done' && (
        <div className="verify-result verify-invalid">
          <div className="verify-status">BADGE DEACTIVATED</div>
          <p>
            Badge <strong>{serial}</strong> has been deactivated and now shows
            REVOKED on its verification page. It can no longer be used.
          </p>
          <p>
            Contact the owner to have a replacement badge issued — the old
            serial stays revoked.
          </p>
          <p>
            <a href={`/verify/${serial}`}>See the verification page for {serial}</a>
          </p>
        </div>
      )}

      <footer className="site-footer">
        <a href="/">← Back to badge verification</a>
      </footer>
    </main>
  );
}
