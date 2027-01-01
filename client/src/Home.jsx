import { useEffect, useState } from 'react';
import { api } from './api.js';
import Dashboard from './Dashboard.jsx';
import Admin from './Admin.jsx';
import Shell from './Shell.jsx';
import { PlanCards } from './Pricing.jsx';

const ADMIN_ROLES = ['support_admin', 'super_admin'];

// Everything shown after login: "/" is the expenses, then "/pricing" and "/admin"
export default function Home({ onSessionEnd, onLogout }) {
  const [account, setAccount] = useState(null);
  const path = window.location.pathname;

  useEffect(() => {
    api('/api/account').then(setAccount).catch(onSessionEnd);
  }, [onSessionEnd]);

  const isAdmin = ADMIN_ROLES.includes(account?.role);

  let title = 'My expenses';
  let page = <Dashboard onSessionEnd={onSessionEnd} />;
  if (path === '/pricing') {
    title = 'Plans';
    page = <PlanCards />;
  } else if (path.startsWith('/admin')) {
    title = 'Admin panel';
    if (!account) page = <p className="muted">Loading...</p>;
    else if (isAdmin) page = <Admin account={account} onSessionEnd={onSessionEnd} />;
    else page = <p className="alert">You do not have access to the admin panel.</p>;
  }

  return (
    <Shell account={account} isAdmin={isAdmin} onLogout={onLogout} title={title}>
      {page}
    </Shell>
  );
}
