import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';

const ROLE_NAMES = { customer: 'Customer', support_admin: 'Support admin', super_admin: 'Super admin' };
const date = (value) => new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const dateTime = (value) => new Date(value).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });

// The server checks the role on every request. This screen only displays what it is given.
const planName = (user) =>
  user.plan === 'pro' && new Date(user.planExpiresAt) > new Date() ? `Pro until ${date(user.planExpiresAt)}` : 'Free';

function PlanSettings({ plan, onSave }) {
  const [price, setPrice] = useState(String(plan.price / 100));
  const [expenseLimit, setLimit] = useState(String(plan.expenseLimit));

  function submit(event) {
    event.preventDefault();
    onSave(plan.key, { price, expenseLimit });
  }

  return (
    <form className="plan-form" onSubmit={submit}>
      <strong>{plan.name}</strong>
      <label className="field">
        Price a month (Rs)
        <input type="number" min="0" step="0.01" required disabled={plan.key === 'free'} value={price} onChange={(e) => setPrice(e.target.value)} />
      </label>
      <label className="field">
        Expenses a month (0 = no limit)
        <input type="number" min="0" step="1" required value={expenseLimit} onChange={(e) => setLimit(e.target.value)} />
      </label>
      <button className="button">Save {plan.name}</button>
    </form>
  );
}

export default function Admin({ account, onSessionEnd }) {
  const [data, setData] = useState(null);
  const [entries, setEntries] = useState([]);
  const [plans, setPlans] = useState([]);
  const [saved, setSaved] = useState('');
  const [search, setSearch] = useState('');
  const [confirming, setConfirming] = useState(null);
  const [error, setError] = useState('');

  const showError = useCallback(
    (err) => (err.status === 401 ? onSessionEnd() : setError(err.message)),
    [onSessionEnd]
  );

  const load = useCallback(async () => {
    try {
      const [users, audit, pricing] = await Promise.all([
        api('/api/admin/users'),
        api('/api/admin/audit'),
        api('/api/plans'),
      ]);
      setPlans(pricing.plans);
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

  async function setPlan(user, choice) {
    const months = Number(choice);
    const text = months ? `Give ${user.email} Pro for ${months} month(s)?` : `Move ${user.email} to Free?`;
    if (!window.confirm(text)) return;
    setError('');
    try {
      await api(`/api/admin/users/${user._id}/plan`, months ? { plan: 'pro', months } : { plan: 'free' }, 'PATCH');
      await load();
    } catch (err) {
      showError(err);
    }
  }

  async function savePlan(key, values) {
    setError('');
    setSaved('');
    try {
      await api(`/api/admin/plans/${key}`, values, 'PUT');
      await load();
      setSaved('Plan saved.');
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
              <tr><th>Email</th><th>Role</th><th>Joined</th><th>MFA</th><th>Status</th><th>Plan</th>{canChange && <th>Action</th>}</tr>
            </thead>
            <tbody>
              {shown.map((user) => (
                <tr key={user._id}>
                  <td>{user.email}</td>
                  <td>{ROLE_NAMES[user.role] || 'Customer'}</td>
                  <td>{date(user.createdAt)}</td>
                  <td>{user.mfaEnabled ? 'On' : 'Not set up'}</td>
                  <td><span className={`badge ${user.status}`}>{user.status === 'suspended' ? 'Suspended' : 'Active'}</span></td>
                  <td>{planName(user)}</td>
                  {canChange && (
                    <td>
                      <select aria-label={`Change plan for ${user.email}`} value="" onChange={(e) => setPlan(user, e.target.value)}>
                        <option value="" disabled>Change plan</option>
                        <option value="1">Pro for 1 month</option>
                        <option value="12">Pro for 1 year</option>
                        <option value="0">Move to Free</option>
                      </select>{' '}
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

      {canChange && (
        <section className="panel">
          <h2>Plans and prices</h2>
          {plans.map((plan) => (
            <PlanSettings key={`${plan.key}-${plan.price}-${plan.expenseLimit}`} plan={plan} onSave={savePlan} />
          ))}
          {saved && <p className="muted" role="status">{saved}</p>}
        </section>
      )}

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
