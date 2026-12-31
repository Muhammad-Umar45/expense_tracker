// Downloads the listed expenses as a file that Excel and Google Sheets can open
export function downloadCsv(expenses, month) {
  // Quote every value, and stop a note starting with = from running as a spreadsheet formula
  const cell = (value) => {
    const text = String(value ?? '');
    const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
    return `"${safe.replaceAll('"', '""')}"`;
  };
  const rows = [
    ['Date', 'Category', 'Note', 'Amount (Rs)'],
    ...expenses.map((e) => [e.date.slice(0, 10), e.category, e.note, (e.amount / 100).toFixed(2)]),
  ];
  // The first character tells Excel the file is UTF-8, so Urdu notes display correctly
  const text = '\uFEFF' + rows.map((row) => row.map(cell).join(',')).join('\r\n');

  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  link.download = `expenses-${month}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
}
