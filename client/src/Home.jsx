import { useEffect, useState } from 'react';
import { api } from './api.js';
import Dashboard from './Dashboard.jsx';
import Admin from './Admin.jsx';

const ADMIN_ROLES = ['support_admin', 'super_admin'];

// Everything shown after login. "/" is the customer app and "/admin" the admin panel.
export default function Home({ onSessionEnd, onLogout }) {
  const [account, setAccount] = useState(null);
  const onAdminPage = window.location.pathname.startsWith('/admin');

  useEffect(() => {
    api('/api/account').then(setAccount).catch(onSessionEnd);
  }, [onSessionEnd]);

  const isAdmin = ADMIN_ROLES.includes(account?.role);

  let page = <Dashboard onSessionEnd={onSessionEnd} />;
  if (onAdminPage) {
    if (!account) page = <p className="muted">Loading...</p>;
    else if (isAdmin) page = <Admin account={account} onSessionEnd={onSessionEnd} />;
    else page = <p className="alert">You do not have access to the admin panel.</p>;
  }

  return (
    <>
      <header className="topbar">
        <div className={onAdminPage ? 'wrap wide' : 'wrap'}>
          <span className="brand">Expense Tracker{onAdminPage && ' Admin'}</span>
          <nav>
            {onAdminPage && <a href="/">My expenses</a>}
            {!onAdminPage && isAdmin && <a href="/admin">Admin panel</a>}
            <button className="button ghost" onClick={onLogout}>Log out</button>
          </nav>
        </div>
      </header>
      <main className={onAdminPage ? 'wrap wide dashboard' : 'wrap dashboard'}>{page}</main>
    </>
  );
}
