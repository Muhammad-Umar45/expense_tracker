import { useEffect, useState } from 'react';

export default function App() {
  const [health, setHealth] = useState({ status: 'checking...', database: 'checking...' });

  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json())
      .then(setHealth)
      .catch(() => setHealth({ status: 'unreachable', database: 'unknown' }));
  }, []);

  return (
    <main>
      <h1>Expense Tracker</h1>
      <p>Server: {health.status}</p>
      <p>Database: {health.database}</p>
    </main>
  );
}
