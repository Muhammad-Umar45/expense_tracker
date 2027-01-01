import { useEffect, useState } from 'react';
import { api } from './api.js';
import { money } from './format.js';

// Public page at /pricing
export default function Pricing({ loggedIn }) {
  const [plans, setPlans] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/api/plans').then((data) => setPlans(data.plans)).catch((err) => setError(err.message));
  }, []);

  return (
    <>
      <header className="topbar">
        <div className="wrap">
          <span className="brand">Expense Tracker</span>
          <nav>
            <a href="/">{loggedIn ? 'My expenses' : 'Log in or sign up'}</a>
          </nav>
        </div>
      </header>
      <main className="wrap dashboard">
        <h1>Plans</h1>
        {error && <p className="alert" role="alert">{error}</p>}
        {!plans && !error && <p className="muted">Loading...</p>}
        <div className="plans">
          {plans?.map((plan) => (
            <section className="panel" key={plan.key}>
              <h2>{plan.name}</h2>
              <p className="price">
                {money(plan.price)} <span className="muted">a month</span>
              </p>
              <ul>
                <li>{plan.expenseLimit ? `${plan.expenseLimit} new expenses each month` : 'Unlimited expenses'}</li>
                <li>Monthly budget and charts</li>
                <li>CSV export</li>
                <li>Password and authenticator code login</li>
              </ul>
            </section>
          ))}
        </div>
        <p className="muted">Online payment is not available yet. To get Pro, contact support.</p>
      </main>
    </>
  );
}
