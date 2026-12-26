import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useLeague } from '../lib/LeagueContext';
import { isDemo } from '../lib/supabase';
import { ErrorState, Loading } from './State';

const LINKS = [
  ['/table', 'Table'],
  ['/fixtures', 'Fixtures & results'],
  ['/teams', 'Teams'],
  ['/players', 'Players'],
  ['/transfers', 'Transfers'],
  ['/news', 'News'],
];

export default function Layout() {
  const { data, error, reload } = useLeague();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);

  const name = data?.settings.league_name ?? 'TPS Stars League';
  useEffect(() => {
    document.title = name;
  }, [name, pathname]);

  return (
    <>
      <a className="skip" href="#content">Skip to content</a>
      <header className="header">
        <div className="wrap header-bar">
          <Link to="/" className="brand">
            <img src="/logo.png" alt="" width="56" height="56" />
            <span>{name}</span>
            {data && <span className="season-chip">{data.settings.season_label}</span>}
          </Link>
          <button type="button" className="menu-button" aria-expanded={open} aria-controls="main-nav" onClick={() => setOpen((v) => !v)}>
            {open ? 'Close' : 'Menu'}
          </button>
          <nav id="main-nav" className={open ? 'nav open' : 'nav'} aria-label="Main">
            {LINKS.map(([to, label]) => (
              <NavLink key={to} to={to}>{label}</NavLink>
            ))}
          </nav>
        </div>
      </header>

      {isDemo && <p className="notice">Showing demonstration data. Connect Supabase to publish your league.</p>}

      <main id="content" key={pathname} className="page">
        {data ? (
          <>
            {error && <div className="wrap"><ErrorState message={error} onRetry={reload} /></div>}
            <Outlet />
          </>
        ) : error ? (
          <div className="wrap section"><ErrorState message={error} onRetry={reload} /></div>
        ) : (
          <Loading label="Loading league data" />
        )}
      </main>

      <footer className="footer">
        <div className="wrap">
          <div className="footer-top">
            <img src="/logo.png" alt="" width="120" height="120" />
            <nav aria-label="Footer">
              {LINKS.map(([to, label]) => (
                <Link key={to} to={to}>{label}</Link>
              ))}
              <Link to="/admin">Admin sign in</Link>
            </nav>
          </div>
          <p className="footer-name">{name}</p>
          <p className="footer-motto">Compete. Improve. Be a star.</p>
          <p className="footer-meta">
            {data && <span>{data.settings.season_label}, {data.settings.current_season}</span>}
            <button type="button" className="to-top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
              Back to top
            </button>
            {data?.settings.contact_email && (
              <a href={`mailto:${data.settings.contact_email}`}>{data.settings.contact_email}</a>
            )}
          </p>
        </div>
      </footer>
    </>
  );
}
