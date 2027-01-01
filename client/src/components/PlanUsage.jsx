import { useEffect, useState } from 'react';
import { api } from '../api.js';

// "version" changes after an expense is saved or deleted, so the count stays right
export default function PlanUsage({ version }) {
  const [account, setAccount] = useState(null);

  useEffect(() => {
    api('/api/account').then(setAccount).catch(() => {});
  }, [version]);

  if (!account) return null;
  const { plan, used, limit, planExpiresAt } = account;
  const full = limit > 0 && used >= limit;

  return (
    <p className={full ? 'plan-usage full' : 'plan-usage'}>
      <span>
        {limit > 0
          ? `${plan} plan: ${used} of ${limit} new expenses used this month`
          : `${plan} plan: unlimited expenses`}
        {planExpiresAt && ` until ${new Date(planExpiresAt).toLocaleDateString('en-GB', { dateStyle: 'medium' })}`}
      </span>
      <a href="/pricing">See plans</a>
    </p>
  );
}
