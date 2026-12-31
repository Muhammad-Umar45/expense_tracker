import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { CATEGORIES, money, today } from '../format.js';

const monthName = (month, style) =>
  new Date(`${month}-01T00:00:00Z`).toLocaleDateString('en-GB', { timeZone: 'UTC', month: style });

// How much of this month went to each category
export function CategoryChart({ expenses, total }) {
  const rows = CATEGORIES.map((category) => ({
    ...category,
    sum: expenses.filter((e) => e.category === category.id).reduce((all, e) => all + e.amount, 0),
  }))
    .filter((row) => row.sum > 0)
    .sort((a, b) => b.sum - a.sum);

  return (
    <section className="panel">
      <h2>Where it went</h2>
      {rows.length === 0 && <p className="muted">Add an expense to see the split.</p>}
      {rows.map((row) => (
        <div key={row.id}>
          <div className="bar-label">
            <span>{row.label}</span>
            <span>{money(row.sum)} ({Math.round((row.sum / total) * 100)}%)</span>
          </div>
          <div className="bar">
            <div style={{ width: `${(row.sum / total) * 100}%`, background: row.color }} />
          </div>
        </div>
      ))}
    </section>
  );
}

// End the chart at the current month while the chosen month is one of the latest six,
// so the columns stay still when you click them
function chartEnd(month) {
  const now = today().slice(0, 7);
  const first = new Date(`${now}-01T00:00:00Z`);
  first.setUTCMonth(first.getUTCMonth() - 5);
  return month >= first.toISOString().slice(0, 7) && month <= now ? now : month;
}

// Totals for six months. Selecting a column opens that month.
export function TrendChart({ month, version, onSelect, onError }) {
  const [months, setMonths] = useState([]);
  const end = chartEnd(month);

  useEffect(() => {
    let outdated = false;
    api(`/api/expenses/trend?month=${end}`)
      .then((data) => !outdated && setMonths(data.months))
      .catch(onError);
    return () => {
      outdated = true;
    };
  }, [end, version, onError]);

  const highest = Math.max(1, ...months.map((item) => item.total));

  return (
    <section className="panel">
      <h2>Last six months</h2>
      <div className="trend">
        {months.map((item) => (
          <button type="button" key={item.month} className={item.month === month ? 'current' : ''} onClick={() => onSelect(item.month)} title={money(item.total)} aria-label={`${monthName(item.month, 'long')}: ${money(item.total)}`}>
            <span className="column">
              <span style={{ height: `${(item.total / highest) * 100}%` }} />
            </span>
            {monthName(item.month, 'short')}
          </button>
        ))}
      </div>
    </section>
  );
}
