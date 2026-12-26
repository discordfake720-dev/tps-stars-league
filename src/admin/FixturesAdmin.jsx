import { useState } from 'react';
import { clearResult, deleteRow, saveRow } from '../lib/api';
import { formatDay, formatTime, STATUSES, toLocalInput } from '../lib/format';
import { useLeague } from '../lib/LeagueContext';
import ResultEditor from './ResultEditor';
import { AdminHead, AdminTable, Confirm, FormModal, RowButton, useAction } from './ui';

export default function FixturesAdmin() {
  const { data, teamById, resultByFixture, seasonFixtures } = useLeague();
  const [editing, setEditing] = useState(null);
  const [scoring, setScoring] = useState(null);
  const [confirm, setConfirm] = useState(null); // { type: 'delete' | 'clear', fixture }
  const { run, busy, error } = useAction();

  const teamOptions = [['', 'Choose a team'], ...data.teams.filter((t) => t.active).map((t) => [t.id, t.name])];
  const hasResult = editing?.id && resultByFixture.has(editing.id);
  const name = (f) => `${teamById.get(f.home_team_id)?.name} v ${teamById.get(f.away_team_id)?.name}`;

  const fields = [
    ...(hasResult
      ? []
      : [
          { name: 'home_team_id', label: 'Home team', type: 'select', options: teamOptions, required: true },
          { name: 'away_team_id', label: 'Away team', type: 'select', options: teamOptions, required: true },
          { name: 'status', label: 'Status', type: 'select', options: ['scheduled', 'postponed', 'cancelled'].map((s) => [s, STATUSES[s]]) },
        ]),
    { name: 'kickoff', label: 'Date and kick-off (your time)', type: 'datetime-local', required: true },
    { name: 'matchday', label: 'Matchday', type: 'number', min: 1, required: true },
    { name: 'venue', label: 'Venue (blank uses the home ground)' },
    { name: 'season', label: 'Season', required: true },
  ];

  const save = (v) =>
    run(async () => {
      if (v.home_team_id === v.away_team_id) throw new Error('Choose two different teams.');
      const values = {
        season: v.season.trim(),
        matchday: Number(v.matchday),
        kickoff: new Date(v.kickoff).toISOString(),
        venue: v.venue.trim() || teamById.get(v.home_team_id)?.stadium || null,
      };
      if (!hasResult) Object.assign(values, { home_team_id: v.home_team_id, away_team_id: v.away_team_id, status: v.status });
      await saveRow('fixtures', values, editing.id);
    }, 'Fixture saved');

  const blank = () => ({
    home_team_id: '', away_team_id: '', status: 'scheduled', kickoff: '',
    matchday: Math.max(1, ...seasonFixtures.map((f) => f.matchday)), venue: '', season: data.settings.current_season,
  });

  return (
    <>
      <AdminHead title="Fixtures & results" action="Create fixture" onAction={() => setEditing(blank())} />
      <AdminTable
        rows={seasonFixtures}
        empty={`No fixtures for ${data.settings.current_season} yet.`}
        columns={[
          ['Day', (f) => f.matchday],
          ['Date', (f) => `${formatDay(f.kickoff)}, ${formatTime(f.kickoff)}`],
          ['Match', name],
          ['Score', (f) => {
            const r = resultByFixture.get(f.id);
            return r ? `${r.home_score} - ${r.away_score}` : '-';
          }],
          ['Status', (f) => STATUSES[f.status]],
        ]}
        actions={(f) => (
          <>
            {f.status !== 'cancelled' && (
              <RowButton label={`Result for ${name(f)}`} onClick={() => setScoring(f)}>Result</RowButton>
            )}
            <RowButton label={`Edit ${name(f)}`} onClick={() => setEditing({ ...f, kickoff: toLocalInput(f.kickoff), venue: f.venue ?? '' })}>Edit</RowButton>
            {resultByFixture.has(f.id) && (
              <RowButton label={`Clear result for ${name(f)}`} onClick={() => setConfirm({ type: 'clear', fixture: f })}>Clear</RowButton>
            )}
            <RowButton label={`Delete ${name(f)}`} danger onClick={() => setConfirm({ type: 'delete', fixture: f })}>Delete</RowButton>
          </>
        )}
      />
      {editing && (
        <FormModal
          title={editing.id ? 'Edit fixture' : 'Create fixture'}
          fields={fields}
          initial={editing}
          submitLabel="Save fixture"
          busy={busy}
          error={error}
          onSubmit={save}
          onClose={() => setEditing(null)}
        />
      )}
      {scoring && <ResultEditor fixture={scoring} onClose={() => setScoring(null)} />}
      {confirm && (
        <Confirm
          title={confirm.type === 'delete' ? 'Delete fixture?' : 'Clear result?'}
          message={`${name(confirm.fixture)}: the score and player statistics for this match will be removed.`}
          confirmLabel={confirm.type === 'delete' ? 'Delete fixture' : 'Clear result'}
          busy={busy}
          error={error}
          onConfirm={() =>
            confirm.type === 'delete'
              ? run(() => deleteRow('fixtures', confirm.fixture.id), 'Fixture deleted')
              : run(() => clearResult(confirm.fixture.id), 'Result cleared')
          }
          onClose={() => setConfirm(null)}
        />
      )}
    </>
  );
}
