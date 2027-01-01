import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';
import { money, today } from './format.js';
import ExpenseForm from './components/ExpenseForm.jsx';
import ExpenseList from './components/ExpenseList.jsx';
import Budget from './components/Budget.jsx';
import PlanUsage from './components/PlanUsage.jsx';
import { CategoryChart, TrendChart } from './components/Charts.jsx';

export default function Dashboard({ onSessionEnd }) {
  const [month, setMonth] = useState(today().slice(0, 7));
  const [list, setList] = useState({ expenses: [], total: 0, month: '' });
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0); // changes after a save, to reload

  const showError = useCallback(
    (err) => (err.status === 401 ? onSessionEnd() : setError(err.message)),
    [onSessionEnd]
  );

  useEffect(() => {
    let outdated = false; // ignore a slow reply for a month we have left
    api(`/api/expenses?month=${month}`)
      .then((data) => !outdated && setList({ ...data, month }))
      .catch(showError);
    return () => {
      outdated = true;
    };
  }, [month, version, showError]);

  function changeMonth(next) {
    setEditing(null);
    setMonth(next);
  }

  async function save(form) {
    setError('');
    try {
      if (editing) await api(`/api/expenses/${editing._id}`, form, 'PUT');
      else await api('/api/expenses', form);
      setEditing(null);
      setMonth(form.date.slice(0, 7)); // show the month of the saved expense
      setVersion((v) => v + 1);
      return true;
    } catch (err) {
      showError(err);
      return false;
    }
  }

  async function remove(id) {
    setError('');
    try {
      await api(`/api/expenses/${id}`, undefined, 'DELETE');
      if (editing?._id === id) setEditing(null);
      setVersion((v) => v + 1);
    } catch (err) {
      showError(err);
    }
  }

  function edit(expense) {
    setError('');
    setEditing(expense);
    window.scrollTo({ top: 0 });
  }

  const loading = list.month !== month;

  return (
    <>
      <PlanUsage version={version} />
      {error && <p className="alert" role="alert">{error}</p>}

      <div className="board">
        <ExpenseForm key={editing?._id || 'new'} editing={editing} onSave={save} onCancel={() => setEditing(null)} />
        <section className="panel">
          <h2>Expenses</h2>
          <label className="month">
            Month <input type="month" value={month} onChange={(e) => e.target.value && changeMonth(e.target.value)} />
          </label>
          {loading ? (
            <p className="muted">Loading your expenses...</p>
          ) : (
            <>
              <p className="total">{money(list.total)}</p>
              <Budget total={list.total} onError={showError} />
              <div>
                <ExpenseList expenses={list.expenses} month={month} editingId={editing?._id} onEdit={edit} onDelete={remove} />
              </div>
            </>
          )}
        </section>
      </div>

      <div className="charts">
        <CategoryChart expenses={loading ? [] : list.expenses} total={list.total} />
        <TrendChart month={month} version={version} onSelect={changeMonth} onError={showError} />
      </div>
    </>
  );
}
