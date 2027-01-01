import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';

const ROLE_NAMES = { customer: 'Customer', support_admin: 'Support admin', super_admin: 'Super admin' };
const date = (value) => new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const dateTime = (value) => new Date(value).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });

// The server checks the role on every request. This screen only displays what it is given.
export default function Admin({ account, onSessionEnd }) {
  const [data, setData] = useState(null);
  const [entries, setEntries] = useState([]);
  const [search, setSearch] = useState('');
  const [confirming, setConfirming] = useState(null);
  const [error, setError] = useState('');

  const showError = useCallback(
    (err) => (err.status === 401 ? onSessionEnd() : setError(err.message)),
    [onSessionEnd]
  );

  const load = useCallback(async () => {
    try {
      const [users, audit] = await Promise.all([api('/api/admin/users'), api('/api/admin/audit')]);
      setData(users);
      setEntries(audit.entries);
    } catch (err) {
      showError(err);
    }
  }, [showError]);

  useEffect(() => {
    load();
  }, [load]);

  async function setStatus(user, status) {
    setError('');
    setConfirming(null);
    try {
      await api(`/api/admin/users/${user._id}/status`, { status }, 'PATCH');
      await load();
    } catch (err) {
      showError(err);
    }
  }

  if (!data) return error ? <p className="alert" role="alert">{error}</p> : <p className="muted">Loading...</p>;

  const canChange = account.role === 'super_admin';
  const shown = data.users.filter((user) => user.email.includes(search.trim().toLowerCase()));

  return (
    <>
      <div className="stats">
        {[['Total users', data.counts.total], ['Active', data.counts.active], ['Suspended', data.counts.suspended]].map(([label, value]) => (
          <div className="panel" key={label}>
            <span className="muted">{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      {error && <p className="alert" role="alert">{error}</p>}

      <section className="panel">
        <h2>Users</h2>
        <div className="tools">
          <input type="search" placeholder="Search by email" aria-label="Search by email" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="scroll">
          <table className="admin-table">
            <thead>
              <tr><th>Email</th><th>Role</th><th>Joined</th><th>MFA</th><th>Status</th>{canChange && <th>Action</th>}</tr>
            </thead>
            <tbody>
              {shown.map((user) => (
                <tr key={user._id}>
                  <td>{user.email}</td>
                  <td>{ROLE_NAMES[user.role] || 'Customer'}</td>
                  <td>{date(user.createdAt)}</td>
                  <td>{user.mfaEnabled ? 'On' : 'Not set up'}</td>
                  <td><span className={`badge ${user.status}`}>{user.status === 'suspended' ? 'Suspended' : 'Active'}</span></td>
                  {canChange && (
                    <td>
                      {user.email === account.email && <span className="muted">You</span>}
                      {user.email !== account.email && user.status === 'suspended' && (
                        <button className="link" onClick={() => setStatus(user, 'active')}>Activate</button>
                      )}
                      {user.email !== account.email && user.status !== 'suspended' && confirming !== user._id && (
                        <button className="link" onClick={() => setConfirming(user._id)}>Suspend</button>
                      )}
                      {user.status !== 'suspended' && confirming === user._id && (
                        <>
                          <button className="link danger" onClick={() => setStatus(user, 'suspended')}>Confirm suspend</button>
                          <button className="link" onClick={() => setConfirming(null)}>Keep</button>
                        </>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {shown.length === 0 && <p className="empty">No user matches that email.</p>}
      </section>

      <section className="panel">
        <h2>Audit log</h2>
        {entries.length === 0 && <p className="muted">No admin actions yet.</p>}
        <ul className="audit">
          {entries.map((entry) => (
            <li key={entry._id}>
              <span>{entry.actorEmail} {entry.action} {entry.targetEmail}</span>
              <small className="muted">{dateTime(entry.createdAt)}</small>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
