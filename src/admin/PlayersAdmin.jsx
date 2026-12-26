import { useState } from 'react';
import { deleteRow, saveRow } from '../lib/api';
import { POSITIONS } from '../lib/format';
import { useLeague } from '../lib/LeagueContext';
import { AdminHead, AdminTable, Confirm, FormModal, RowButton, useAction } from './ui';

const BLANK = { name: '', team_id: '', position: 'MF', shirt_number: '', nationality: '', photo_url: '' };

export default function PlayersAdmin() {
  const { data, teamById } = useLeague();
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [query, setQuery] = useState('');
  const { run, busy, error } = useAction();

  const fields = [
    { name: 'name', label: 'Full name', required: true, maxLength: 80 },
    { name: 'position', label: 'Position', type: 'select', options: Object.entries(POSITIONS) },
    // Moving an existing player is a transfer, so the history stays accurate.
    ...(editing?.id
      ? []
      : [{ name: 'team_id', label: 'Team', type: 'select', options: [['', 'Free agent'], ...data.teams.map((t) => [t.id, t.name])] }]),
    { name: 'shirt_number', label: 'Shirt number', type: 'number', min: 1, max: 99 },
    { name: 'nationality', label: 'Nationality' },
    { name: 'photo_url', label: 'Photo web address (optional)', type: 'url', wide: true },
  ];

  const save = (v) =>
    run(async () => {
      const values = {
        name: v.name.trim(),
        position: v.position,
        shirt_number: v.shirt_number ? Number(v.shirt_number) : null,
        nationality: v.nationality || null,
        photo_url: v.photo_url || null,
      };
      if (!editing.id) values.team_id = v.team_id || null;
      await saveRow('players', values, editing.id);
    }, editing.id ? 'Player saved' : 'Player registered');

  const list = data.players.filter((p) => p.name.toLowerCase().includes(query.toLowerCase()));

  return (
    <>
      <AdminHead title="Players" action="Register player" onAction={() => setEditing(BLANK)} />
      <div className="filters">
        <label className="field inline">
          <span>Search</span>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
      </div>
      <AdminTable
        rows={list}
        empty={query ? 'No players match that name.' : 'No players yet. Register your first player.'}
        columns={[
          ['Name', (p) => p.name],
          ['Team', (p) => teamById.get(p.team_id)?.name ?? 'Free agent'],
          ['Position', (p) => POSITIONS[p.position]],
          ['No.', (p) => p.shirt_number ?? '-'],
        ]}
        actions={(p) => (
          <>
            <RowButton
              label={`Edit ${p.name}`}
              onClick={() => setEditing({ ...p, shirt_number: p.shirt_number ?? '', nationality: p.nationality ?? '', photo_url: p.photo_url ?? '' })}
            >
              Edit
            </RowButton>
            <RowButton label={`Delete ${p.name}`} danger onClick={() => setDeleting(p)}>Delete</RowButton>
          </>
        )}
      />
      {editing && (
        <FormModal
          title={editing.id ? 'Edit player' : 'Register player'}
          fields={fields}
          initial={editing}
          submitLabel={editing.id ? 'Save player' : 'Register player'}
          busy={busy}
          error={error}
          onSubmit={save}
          onClose={() => setEditing(null)}
        >
          {() => editing.id && <p className="wide">To move this player to another club, record a transfer.</p>}
        </FormModal>
      )}
      {deleting && (
        <Confirm
          title={`Delete ${deleting.name}?`}
          message="This also removes their appearances, goals, assists and transfer history. This cannot be undone."
          confirmLabel="Delete player"
          busy={busy}
          error={error}
          onConfirm={() => run(() => deleteRow('players', deleting.id), 'Player deleted')}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}
