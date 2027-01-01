import { useCallback, useEffect, useState } from 'react';
import AuthLayout from './AuthLayout.jsx';
import AuthForm from './AuthForm.jsx';
import MfaStep from './MfaStep.jsx';
import Home from './Home.jsx';
import Pricing from './Pricing.jsx';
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
    await api('/api/auth/logout', {}).catch(() => {});
    advance('anonymous');
  }

  if (status === 'loading') return <p className="loading">Loading...</p>;

  if (window.location.pathname === '/pricing') return <Pricing loggedIn={status === 'authenticated'} />;

  if (status === 'authenticated') return <Home onSessionEnd={endSession} onLogout={logout} />;

  return (
    <AuthLayout>
      {status === 'anonymous' ? (
        <AuthForm onDone={advance} notice={notice} />
      ) : (
        <MfaStep needsSetup={status === 'mfa_setup_required'} onDone={advance} onExpired={codeStepExpired} onBack={logout} />
      )}
    </AuthLayout>
  );
}
