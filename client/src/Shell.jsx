// The frame around every logged-in page: a sidebar for moving around, and the page beside it
export default function Shell({ account, isAdmin, onLogout, title, children }) {
  const path = window.location.pathname;
  const links = [
    { href: '/', label: 'My expenses' },
    { href: '/pricing', label: 'Plans' },
    ...(isAdmin ? [{ href: '/admin', label: 'Admin panel' }] : []),
  ];

  return (
    <div className="shell">
      <header className="sidebar">
        <span className="brand">Expense Tracker</span>
        <nav aria-label="Main">
          {links.map((link) => (
            <a key={link.href} href={link.href} aria-current={path === link.href ? 'page' : undefined}>
              {link.label}
            </a>
          ))}
        </nav>
        <div className="who">
          {account && <span className="email">{account.email}</span>}
          <button className="button ghost" onClick={onLogout}>Log out</button>
        </div>
      </header>
      <main className="content dashboard">
        <h1>{title}</h1>
        {children}
      </main>
    </div>
  );
}
