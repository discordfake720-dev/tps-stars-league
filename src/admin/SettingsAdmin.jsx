import { useState } from 'react';
import { saveRow } from '../lib/api';
import { useLeague } from '../lib/LeagueContext';
import { AdminHead, Field, useAction } from './ui';

const FIELDS = [
  { name: 'league_name', label: 'League name', required: true },
  { name: 'short_name', label: 'Short name', required: true },
  { name: 'season_label', label: 'Season title', required: true },
  { name: 'current_season', label: 'Current season (the table counts this one)', required: true },
  { name: 'points_win', label: 'Points for a win', type: 'number', min: 0, required: true },
  { name: 'points_draw', label: 'Points for a draw', type: 'number', min: 0, required: true },
  { name: 'points_loss', label: 'Points for a loss', type: 'number', min: 0, required: true },
  { name: 'contact_email', label: 'Public contact email (optional)', type: 'email' },
];

export default function SettingsAdmin() {
  const { data } = useLeague();
  const [values, setValues] = useState(data.settings);
  const { run, busy, error } = useAction();

  const submit = (e) => {
    e.preventDefault();
    const { id, ...rest } = values;
    for (const key of ['points_win', 'points_draw', 'points_loss']) rest[key] = Number(rest[key]);
    run(() => saveRow('league_settings', rest, id), 'Settings saved');
  };

  return (
    <>
      <AdminHead title="League settings" />
      <form onSubmit={submit}>
        <div className="form-grid">
          {FIELDS.map((f) => (
            <Field key={f.name} field={f} value={values[f.name]} onChange={(n, v) => setValues((s) => ({ ...s, [n]: v }))} />
          ))}
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="form-actions">
          <button type="submit" className="button" disabled={busy}>{busy ? 'Saving…' : 'Save settings'}</button>
        </div>
      </form>
    </>
  );
}
