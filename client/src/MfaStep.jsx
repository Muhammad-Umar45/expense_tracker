import { useEffect, useState } from 'react';
import { api } from './api.js';

export default function MfaStep({ needsSetup, onDone, onExpired }) {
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
      <h2>{needsSetup ? 'Set up MFA' : 'Enter your code'}</h2>
      {setup && (
        <>
          <p>Scan this with Microsoft Authenticator or Google Authenticator.</p>
          <img src={setup.qrCode} alt="QR code for your authenticator app" />
          <p>
            Cannot scan? Enter this key: <code>{setup.secret}</code>
          </p>
        </>
      )}
      <label>
        6-digit code{' '}
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          required
        />
      </label>{' '}
      <button type="submit">Verify</button>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
