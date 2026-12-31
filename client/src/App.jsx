import { useCallback, useEffect, useState } from 'react';
import AuthForm from './AuthForm.jsx';
import MfaStep from './MfaStep.jsx';
import Dashboard from './Dashboard.jsx';
import { api } from './api.js';

export default function App() {
  const [status, setStatus] = useState('loading');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    api('/api/auth/me')
      .then((data) => setStatus(data.status))
      .catch(() => setStatus('anonymous'));
  }, []);

  // Used when the server says the session has expired
  const endSession = useCallback(() => setStatus('anonymous'), []);

  function codeStepExpired() {
    setNotice('Your login timed out. Please enter your password again.');
    setStatus('anonymous');
  }

  // Clear the old message once the user moves on
  function advance(nextStatus) {
    setNotice('');
    setStatus(nextStatus);
  }

  async function logout() {
    await api('/api/auth/logout', {});
    setStatus('anonymous');
  }

  return (
    <main>
      <h1>Expense Tracker</h1>
      {status === 'loading' && <p>Loading...</p>}
      {status === 'anonymous' && notice && <p role="alert">{notice}</p>}
      {status === 'anonymous' && <AuthForm onDone={advance} />}
      {(status === 'mfa_setup_required' || status === 'mfa_required') && (
        <MfaStep
          needsSetup={status === 'mfa_setup_required'}
          onDone={setStatus}
          onExpired={codeStepExpired}
        />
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
