import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { money } from '../format.js';

export default function Budget({ total, onError }) {
  const [budget, setBudget] = useState(0);
  const [value, setValue] = useState('');
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    api('/api/budget').then((data) => setBudget(data.budget)).catch(onError);
  }, [onError]);

  async function save(amount) {
    try {
      const data = await api('/api/budget', { amount }, 'PUT');
      setBudget(data.budget);
      setEditing(false);
    } catch (err) {
      onError(err);
    }
  }

  function submit(event) {
    event.preventDefault();
    save(value);
  }

  if (editing) {
    return (
      <form className="budget-form" onSubmit={submit}>
        <input type="number" min="0.01" step="0.01" required autoFocus aria-label="Monthly budget in rupees" placeholder="Budget per month (Rs)" value={value} onChange={(e) => setValue(e.target.value)} />
        <button className="button primary">Save budget</button>
        <button type="button" className="button" onClick={() => setEditing(false)}>Cancel</button>
        {budget > 0 && (
          <button type="button" className="link" onClick={() => save('')}>Remove budget</button>
        )}
      </form>
    );
  }

  const used = budget ? Math.round((total / budget) * 100) : 0;
  const level = used > 100 ? 'over' : used >= 80 ? 'near' : 'ok';
  const left = budget - total;

  return (
    <div className={`budget ${level}`}>
      {budget > 0 && (
        <div className="track" role="progressbar" aria-label="Budget used" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(used, 100)}>
          <div style={{ width: `${Math.min(used, 100)}%` }} />
        </div>
      )}
      <div className="budget-text">
        <span>
          {!budget && 'No monthly budget set.'}
          {budget > 0 && left >= 0 && `${money(left)} left of ${money(budget)} (${used}% used)`}
          {budget > 0 && left < 0 && `${money(-left)} over your budget of ${money(budget)}`}
        </span>
        <button type="button" className="link" onClick={() => { setValue(budget ? String(budget / 100) : ''); setEditing(true); }}>
          {budget ? 'Change budget' : 'Set budget'}
        </button>
      </div>
    </div>
  );
}
