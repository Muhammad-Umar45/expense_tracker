import { useState } from 'react';
import { categoryOf, formatDay, money } from '../format.js';

export default function ExpenseList({ expenses, editingId, onEdit, onDelete }) {
  const [confirming, setConfirming] = useState(null); // the expense waiting for "Confirm"
  const days = [...new Set(expenses.map((e) => e.date.slice(0, 10)))];

  if (expenses.length === 0) {
    return <p className="empty">Nothing recorded this month. Add your first expense above.</p>;
  }

  return days.map((day) => {
    const items = expenses.filter((e) => e.date.slice(0, 10) === day);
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
}
