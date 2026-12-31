import { useState } from 'react';
import { api } from './api.js';

export default function AuthForm({ onDone, notice }) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const data = await api(isSignUp ? '/api/auth/register' : '/api/auth/login', { email, password });
      onDone(data.status);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <h2>{isSignUp ? 'Create your account' : 'Log in'}</h2>
      {notice && <p className="alert" role="alert">{notice}</p>}
      <label className="field">
        Email
        <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </label>
      <label className="field">
        Password
        <input type={visible ? 'text' : 'password'} autoComplete={isSignUp ? 'new-password' : 'current-password'} value={password} onChange={(e) => setPassword(e.target.value)} minLength={isSignUp ? 8 : undefined} required />
      </label>
      <label className="check">
        <input type="checkbox" checked={visible} onChange={(e) => setVisible(e.target.checked)} /> Show password
      </label>
      {isSignUp && <p className="muted">Use at least 8 characters. Next you will set up an authenticator app.</p>}
      {error && <p className="alert" role="alert">{error}</p>}
      <button className="button primary" disabled={busy}>{isSignUp ? 'Create account' : 'Continue'}</button>
      <button type="button" className="link" onClick={() => { setIsSignUp(!isSignUp); setError(''); }}>
        {isSignUp ? 'I already have an account' : 'Create an account'}
      </button>
    </form>
  );
}
