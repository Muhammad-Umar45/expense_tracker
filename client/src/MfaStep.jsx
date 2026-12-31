import { useEffect, useState } from 'react';
import { api } from './api.js';

export default function MfaStep({ needsSetup, onDone, onExpired, onBack }) {
  const [setup, setSetup] = useState(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!needsSetup) return;
    api('/api/mfa/setup', {})
      .then(setSetup)
      .catch((err) => setError(err.message));
  }, [needsSetup]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    try {
      const data = await api('/api/mfa/verify', { code });
      onDone(data.status);
    } catch (err) {
      // A 401 can mean a wrong code or an expired password step, so ask the server which
      if (err.status === 401) {
        const session = await api('/api/auth/me').catch(() => null);
        if (session?.status === 'anonymous') return onExpired();
      }
      setError(err.message);
      setCode('');
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <h2>{needsSetup ? 'Set up your authenticator' : 'Enter your code'}</h2>
      {needsSetup ? (
        <p>Scan this with Microsoft Authenticator or Google Authenticator, then type the code it shows.</p>
      ) : (
        <p>Open your authenticator app and type the 6-digit code for Expense Tracker.</p>
      )}
      {setup && (
        <>
          <img className="qr" src={setup.qrCode} alt="QR code for your authenticator app" />
          <details>
            <summary>Cannot scan the code?</summary>
            <p>Enter this key in your app: <code>{setup.secret}</code></p>
          </details>
        </>
      )}
      <label className="field">
        6-digit code
        <input className="code" autoFocus value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required />
      </label>
      {error && <p className="alert" role="alert">{error}</p>}
      <button className="button primary">Verify</button>
      <button type="button" className="link" onClick={onBack}>Log in with a different account</button>
    </form>
  );
}
