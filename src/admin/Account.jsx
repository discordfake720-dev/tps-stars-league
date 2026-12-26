import { useState } from 'react';
import { useAuth } from '../lib/AuthContext';
import { AdminHead, useToast } from './ui';

export default function Account() {
  const { changePassword } = useAuth();
  const toast = useToast();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await changePassword(password);
      setPassword('');
      toast('Password changed');
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  };

  return (
    <>
      <AdminHead title="My password" />
      <form onSubmit={submit}>
        <label className="field">
          <span>New password (10+ characters)</span>
          <input type="password" minLength={10} required autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="form-actions">
          <button type="submit" className="button" disabled={busy}>{busy ? 'Saving…' : 'Change password'}</button>
        </div>
      </form>
    </>
  );
}
