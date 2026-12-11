import type { ReactNode } from 'react';

// Two-column layout for the login and forgot-password pages:
// a brand panel on the left (hidden on small screens) and the form on the right.
export function Logo() {
  return (
    <span className="logo" aria-hidden="true">
      <svg viewBox="0 0 32 32" width="32" height="32">
        <rect width="32" height="32" rx="9" fill="currentColor" />
        <circle cx="12" cy="13" r="4" fill="#fff" />
        <circle cx="21" cy="19" r="4" fill="#fff" opacity=".75" />
        <path d="M12 13 21 19" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </span>
  );
}

function BrandPanel() {
  const people = [
    { initials: 'AT', name: 'Alice', text: 'Back from the trip — photos soon!', tone: 'a' },
    { initials: 'BT', name: 'Bob', text: 'Who’s in for Saturday?', tone: 'b' },
    { initials: 'ET', name: 'Eve', text: 'Congrats on the new job!', tone: 'c' },
  ];
  return (
    <section className="brand" aria-hidden="true">
      <div className="brand-top">
        <Logo />
        <span className="brand-name">Social</span>
      </div>
      <div className="brand-body">
        <h2>Stay close to the people who matter.</h2>
        <p>Pick up right where you left off — your feed, friends and messages are waiting.</p>
        <ul className="bubbles">
          {people.map((p) => (
            <li key={p.name} className={`bubble tone-${p.tone}`}>
              <span className="avatar">{p.initials}</span>
              <span>
                <strong>{p.name}</strong>
                <span className="bubble-text">{p.text}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
      <p className="brand-foot">© 2026 Social · Login v1.0</p>
    </section>
  );
}

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="auth">
      <BrandPanel />
      <main className="auth-main">
        <div className="auth-form">
          <div className="mobile-logo">
            <Logo />
            <span className="brand-name">Social</span>
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
