import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';

const CATEGORIES = ['food', 'transport', 'study', 'bills', 'other'];

// Today's date on this computer, as YYYY-MM-DD
function today() {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

const money = (paisa) => `Rs ${(paisa / 100).toLocaleString('en-PK', { minimumFractionDigits: 2 })}`;

const emptyForm = () => ({ amount: '', category: 'food', date: today(), note: '' });

export default function Dashboard({ onSessionEnd }) {
  const [month, setMonth] = useState(today().slice(0, 7));
  const [list, setList] = useState({ expenses: [], total: 0 });
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');

  const showError = useCallback(
    (err) => (err.status === 401 ? onSessionEnd() : setError(err.message)),
    [onSessionEnd]
  );

  const load = useCallback(async () => {
    try {
      setList(await api(`/api/expenses?month=${month}`));
    } catch (err) {
      showError(err);
    }
  }, [month, showError]);

  useEffect(() => {
    load();
  }, [load]);

  const change = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  async function add(event) {
    event.preventDefault();
    setError('');
    try {
      await api('/api/expenses', form);
      setForm(emptyForm());
      // Show the month of the new expense
      if (form.date.slice(0, 7) === month) await load();
      else setMonth(form.date.slice(0, 7));
    } catch (err) {
      showError(err);
    }
  }

  async function remove(id) {
    if (!window.confirm('Delete this expense?')) return;
    setError('');
    try {
      await api(`/api/expenses/${id}`, undefined, 'DELETE');
      await load();
    } catch (err) {
      showError(err);
    }
  }

  return (
    <>
      <section className="panel">
      <h2>Add an expense</h2>
      <form className="add-form" onSubmit={add}>
        <input name="amount" type="number" min="0.01" step="0.01" placeholder="Amount (Rs)" aria-label="Amount" value={form.amount} onChange={change} required />{' '}
        <select name="category" aria-label="Category" value={form.category} onChange={change}>
          {CATEGORIES.map((category) => (
            <option key={category}>{category}</option>
          ))}
        </select>{' '}
        <input name="date" type="date" aria-label="Date" value={form.date} onChange={change} required />{' '}
        <input name="note" placeholder="Note (optional)" aria-label="Note" maxLength={200} value={form.note} onChange={change} />{' '}
        <button type="submit" className="button primary">Add</button>
      </form>
      {error && <p className="alert" role="alert">{error}</p>}
      </section>

      <section className="panel">
      <h2>Expenses</h2>
      <label className="month">
        Month <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
      </label>
      <p className="total">{money(list.total)}</p>
      {list.expenses.length === 0 ? (
        <p>No expenses for this month.</p>
      ) : (
        <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Category</th>
              <th>Note</th>
              <th>Amount</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {list.expenses.map((expense) => (
              <tr key={expense._id}>
                <td>{expense.date.slice(0, 10)}</td>
                <td>{expense.category}</td>
                <td>{expense.note}</td>
                <td>{money(expense.amount)}</td>
                <td>
                  <button className="link" onClick={() => remove(expense._id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}
      </section>
    </>
  );
}
