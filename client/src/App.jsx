import { useEffect, useState } from 'react';
import AuthForm from './AuthForm.jsx';
import { api } from './api.js';

export default function App() {
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    api('/api/auth/me')
      .then((data) => setStatus(data.status))
      .catch(() => setStatus('anonymous'));
  }, []);

  async function logout() {
    await api('/api/auth/logout', {});
    setStatus('anonymous');
  }

  return (
    <main>
      <h1>Expense Tracker</h1>
      {status === 'loading' && <p>Loading...</p>}
      {status === 'anonymous' && <AuthForm onDone={setStatus} />}
      {status === 'mfa_required' && (
        <>
          <p>Password accepted. The 6-digit code step is not built yet.</p>
          <button onClick={logout}>Log out</button>
        </>
      )}
    </main>
  );
}
