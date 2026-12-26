import { useState } from 'react';
import { Link, Navigate, NavLink, Route, Routes } from 'react-router-dom';
import { ErrorState, Loading } from '../components/State';
import { useAuth } from '../lib/AuthContext';
import { useLeague } from '../lib/LeagueContext';
import { canAccess, ROLES } from '../lib/permissions';
import { configError, isDemo } from '../lib/supabase';
import { ToastProvider } from './ui';
import Overview from './Overview';
import TeamsAdmin from './TeamsAdmin';
import PlayersAdmin from './PlayersAdmin';
import FixturesAdmin from './FixturesAdmin';
import TransfersAdmin from './TransfersAdmin';
import NewsAdmin from './NewsAdmin';
import SettingsAdmin from './SettingsAdmin';
import UsersAdmin from './UsersAdmin';
import Account from './Account';
import './admin.css';

const SECTIONS = [
  ['overview', 'Overview', Overview],
  ['teams', 'Teams', TeamsAdmin],
  ['players', 'Players', PlayersAdmin],
  ['fixtures', 'Fixtures & results', FixturesAdmin],
  ['transfers', 'Transfers', TransfersAdmin],
  ['news', 'News', NewsAdmin],
  ['settings', 'League settings', SettingsAdmin],
  ['users', 'Users', UsersAdmin],
  ['account', 'My password', Account],
];

function Gate({ title, children }) {
  return (
    <div className="gate">
      <img src="/logo.png" alt="" width="96" height="96" />
      <h1>{title}</h1>
      {children}
      <p><Link to="/">Back to the website</Link></p>
    </div>
  );
}

function SignIn() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await signIn(email, password);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <Gate title="Admin sign in">
      <form onSubmit={submit} className="form-grid">
        <label className="field wide">
          <span>Email</span>
          <input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="field wide">
          <span>Password</span>
          <input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error && <p className="form-error wide" role="alert">{error}</p>}
        <button type="submit" className="button wide" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </Gate>
  );
}

export default function Admin() {
  const { session, profile, loading, error, retry, signOut } = useAuth();
  const league = useLeague();

  if (configError) return <Gate title="Configuration problem"><p>{configError}</p></Gate>;
  if (isDemo) {
    return (
      <Gate title="Connect Supabase first">
        <p>The dashboard saves to a real database, so it is switched off while the site is showing demonstration data.</p>
        <ol>
          <li>Create a Supabase project and run the SQL migration.</li>
          <li>Copy <code>.env.example</code> to <code>.env.local</code> and add the project URL and publishable key.</li>
          <li>Restart <code>npm run dev</code>.</li>
        </ol>
        <p>The README has each step.</p>
      </Gate>
    );
  }
  if (loading) return <Loading label="Checking your account" />;
  if (!session) return <SignIn />;
  if (error) {
    return (
      <Gate title="Could not load your account">
        <ErrorState message={error} onRetry={retry} />
        <button type="button" className="button ghost" onClick={signOut}>Sign out</button>
      </Gate>
    );
  }
  if (!canAccess(profile?.role, 'overview')) {
    return (
      <Gate title="No admin access">
        <p>You are signed in as {profile?.email}, but this account is not an administrator or editor.</p>
        <button type="button" className="button" onClick={signOut}>Sign out</button>
      </Gate>
    );
  }

  const allowed = SECTIONS.filter(([key]) => canAccess(profile.role, key));
  return (
    <ToastProvider>
      <div className="admin">
        <aside className="admin-side">
          <Link to="/" className="brand"><img src="/logo.png" alt="" width="44" height="44" /><span>TSL Admin</span></Link>
          <nav aria-label="Dashboard">
            {allowed.map(([key, label]) => (
              <NavLink key={key} to={key === 'overview' ? '/admin' : `/admin/${key}`} end>{label}</NavLink>
            ))}
          </nav>
          <div className="admin-who">
            <span>{profile.full_name || profile.email} ({ROLES[profile.role]})</span>
            <button type="button" className="button ghost small" onClick={signOut}>Sign out</button>
          </div>
        </aside>
        <main className="admin-main">
          {!league.data ? (
            league.error ? <ErrorState message={league.error} onRetry={league.reload} /> : <Loading label="Loading league data" />
          ) : (
            <>
              {league.error && <ErrorState message={league.error} onRetry={league.reload} />}
              <Routes>
                {allowed.map(([key, , Section]) => (
                  <Route key={key} path={key === 'overview' ? '/' : key} element={<Section />} />
                ))}
                <Route path="*" element={<Navigate to="/admin" replace />} />
              </Routes>
            </>
          )}
        </main>
      </div>
    </ToastProvider>
  );
}
