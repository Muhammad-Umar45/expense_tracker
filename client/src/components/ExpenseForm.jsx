import { useState } from 'react';
import { CATEGORIES, today } from '../format.js';

const blank = () => ({ amount: '', category: 'food', date: today(), note: '' });

// Used for both adding and editing. "editing" is the expense being changed, if any.
export default function ExpenseForm({ editing, onSave, onCancel }) {
  const [form, setForm] = useState(() =>
    editing
      ? {
          amount: String(editing.amount / 100),
          category: editing.category,
          date: editing.date.slice(0, 10),
          note: editing.note || '',
        }
      : blank()
  );
  const [saving, setSaving] = useState(false);

  const set = (name, value) => setForm((old) => ({ ...old, [name]: value }));

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    const saved = await onSave(form);
    setSaving(false);
    // Keep the category and date, ready for the next one
    if (saved && !editing) setForm((old) => ({ ...old, amount: '', note: '' }));
  }

  return (
    <form className="panel" onSubmit={submit}>
      <h2>{editing ? 'Edit expense' : 'Add an expense'}</h2>
      <label className="field">
        Amount (Rs)
        <input className="amount" type="number" inputMode="decimal" min="0.01" step="0.01" value={form.amount} onChange={(e) => set('amount', e.target.value)} required />
      </label>
      <fieldset className="chips">
        <legend>Category</legend>
        {CATEGORIES.map((item) => (
          <label key={item.id} style={{ '--tone': item.color }}>
            <input type="radio" name="category" checked={form.category === item.id} onChange={() => set('category', item.id)} />
            <span>{item.label}</span>
          </label>
        ))}
      </fieldset>
      <div className="pair">
        <label className="field">
          Date
          <input type="date" value={form.date} onChange={(e) => set('date', e.target.value)} required />
        </label>
        <label className="field">
          Note (optional)
          <input maxLength={200} value={form.note} onChange={(e) => set('note', e.target.value)} />
        </label>
      </div>
      <div className="row">
        <button className="button primary" disabled={saving}>
          {editing ? 'Save changes' : 'Add expense'}
        </button>
        {editing && (
          <button type="button" className="button" onClick={onCancel}>Cancel</button>
        )}
      </div>
    </form>
  );
}
