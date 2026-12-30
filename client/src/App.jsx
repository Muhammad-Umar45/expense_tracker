import { useCallback, useEffect, useState } from 'react';
import AuthForm from './AuthForm.jsx';
import MfaStep from './MfaStep.jsx';
import Dashboard from './Dashboard.jsx';
import { api } from './api.js';

export default function App() {
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    api('/api/auth/me')
      .then((data) => setStatus(data.status))
      .catch(() => setStatus('anonymous'));
  }, []);

  // Used when the server says the session has expired
  const endSession = useCallback(() => setStatus('anonymous'), []);

  async function logout() {
    await api('/api/auth/logout', {});
    setStatus('anonymous');
  }

  return (
    <main>
      <h1>Expense Tracker</h1>
      {status === 'loading' && <p>Loading...</p>}
      {status === 'anonymous' && <AuthForm onDone={setStatus} />}
      {(status === 'mfa_setup_required' || status === 'mfa_required') && (
        <MfaStep needsSetup={status === 'mfa_setup_required'} onDone={setStatus} />
      )}
      {status === 'authenticated' && <Dashboard onSessionEnd={endSession} />}
      {status !== 'loading' && status !== 'anonymous' && (
        <p>
          <button onClick={logout}>Log out</button>
        </p>
      )}
    </main>
  );
}
