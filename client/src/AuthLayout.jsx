// The frame around sign-up, login and the MFA code
export default function AuthLayout({ children }) {
  return (
    <div className="auth">
      <section className="intro">
        <span className="brand">Expense Tracker</span>
        <h1>Know where your money went before the month ends.</h1>
        <p>Record what you spend and see your month at a glance.</p>
        <p className="secure">Your account is protected by a password and a code from your phone.</p>
        <a href="/pricing">See plans and pricing</a>
      </section>
      <main className="card">{children}</main>
    </div>
  );
}
