export const CATEGORIES = [
  { id: 'food', label: 'Food', color: '#b4621a' },
  { id: 'transport', label: 'Transport', color: '#35609f' },
  { id: 'study', label: 'Study', color: '#6e4c9c' },
  { id: 'bills', label: 'Bills', color: '#a83d4e' },
  { id: 'other', label: 'Other', color: '#4e6d5d' },
];

export const categoryOf = (id) => CATEGORIES.find((item) => item.id === id) || CATEGORIES[4];

// Amounts are stored in paisa
export const money = (paisa) =>
  `Rs ${(paisa / 100).toLocaleString('en-PK', { maximumFractionDigits: 2 })}`;

// Today's date on this computer, as YYYY-MM-DD
export function today() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export const formatDay = (value) =>
  new Date(value).toLocaleDateString('en-GB', {
    timeZone: 'UTC',
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  });
