import { useState } from 'react';
import { CATEGORIES, categoryOf, formatDay, money } from '../format.js';
import { downloadCsv } from '../csv.js';

export default function ExpenseList({ expenses, month, editingId, onEdit, onDelete }) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [confirming, setConfirming] = useState(null); // the expense waiting for "Confirm"

  // Search looks at the note and the category name
  const shown = expenses.filter(
    (e) =>
      (filter === 'all' || e.category === filter) &&
      `${e.note || ''} ${e.category}`.toLowerCase().includes(search.trim().toLowerCase())
  );
  const days = [...new Set(shown.map((e) => e.date.slice(0, 10)))];
  const filtering = shown.length !== expenses.length;

  if (expenses.length === 0) {
    return <p className="empty">Nothing recorded this month. Add your first expense above.</p>;
  }

  const groups = days.map((day) => {
    const items = shown.filter((e) => e.date.slice(0, 10) === day);
    return (
      <div className="day" key={day}>
        <h3>
          <span>{formatDay(day)}</span>
          <span>{money(items.reduce((sum, e) => sum + e.amount, 0))}</span>
        </h3>
        <ul>
          {items.map((expense) => {
            const category = categoryOf(expense.category);
            return (
              <li key={expense._id} className={expense._id === editingId ? 'selected' : ''}>
                <span className="dot" style={{ background: category.color }} />
                <div className="what">
                  <strong>{expense.note || category.label}</strong>
                  <small>{category.label}</small>
                </div>
                <span className="value">{money(expense.amount)}</span>
                {confirming === expense._id ? (
                  <div className="actions">
                    <button className="link danger" onClick={() => onDelete(expense._id)}>Confirm delete</button>
                    <button className="link" onClick={() => setConfirming(null)}>Keep</button>
                  </div>
                ) : (
                  <div className="actions">
                    <button className="link" onClick={() => onEdit(expense)}>Edit</button>
                    <button className="link" onClick={() => setConfirming(expense._id)}>Delete</button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    );
  });

  return (
    <>
      <div className="tools">
        <input type="search" placeholder="Search notes" aria-label="Search notes" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select aria-label="Filter by category" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="all">All categories</option>
          {CATEGORIES.map((item) => (
            <option key={item.id} value={item.id}>{item.label}</option>
          ))}
        </select>
        <button type="button" className="button" disabled={shown.length === 0} onClick={() => downloadCsv(shown, month)}>
          Download CSV
        </button>
      </div>
      {filtering && shown.length > 0 && (
        <p className="muted shown">
          Showing {shown.length} of {expenses.length}: {money(shown.reduce((sum, e) => sum + e.amount, 0))}
        </p>
      )}
      {shown.length === 0 && <p className="empty">No expenses match. Clear the search or choose another category.</p>}
      {groups}
    </>
  );
}
