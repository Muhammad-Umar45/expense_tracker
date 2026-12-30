import { useState } from 'react';
import { api } from './api.js';

export default function AuthForm({ onDone }) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    try {
      const data = await api(isSignUp ? '/api/auth/register' : '/api/auth/login', { email, password });
      onDone(data.status);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <h2>{isSignUp ? 'Sign up' : 'Log in'}</h2>
      <p>
        <label>
          Email <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
      </p>
      <p>
        <label>
          Password{' '}
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={isSignUp ? 8 : undefined}
            required
          />
        </label>
      </p>
      {error && <p role="alert">{error}</p>}
      <button type="submit">{isSignUp ? 'Create account' : 'Next'}</button>{' '}
      <button type="button" onClick={() => { setIsSignUp(!isSignUp); setError(''); }}>
        {isSignUp ? 'I already have an account' : 'Create an account'}
      </button>
    </form>
  );
}
