import { useEffect, useState } from 'react';
import { api } from './api.js';

export default function MfaStep({ needsSetup, onDone }) {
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
