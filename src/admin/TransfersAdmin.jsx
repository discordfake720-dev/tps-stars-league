import { useState } from 'react';
import { deleteTransfer, recordTransfer, saveRow } from '../lib/api';
import { formatDate, todayInput, TRANSFER_TYPES } from '../lib/format';
import { useLeague } from '../lib/LeagueContext';
import { AdminHead, AdminTable, Confirm, FormModal, RowButton, useAction } from './ui';

export default function TransfersAdmin() {
  const { data, teamById, playerById } = useLeague();
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const { run, busy, error } = useAction();
  const club = (id) => teamById.get(id)?.name ?? 'Free agent';

  const fields = [
    ...(editing?.id
      ? []
      : [
          {
            name: 'player_id', label: 'Player', type: 'select', required: true,
            options: [['', 'Choose a player'], ...data.players.map((p) => [p.id, `${p.name} (${club(p.team_id)})`])],
          },
          { name: 'to_team_id', label: 'New club', type: 'select', options: [['', 'No club (release)'], ...data.teams.map((t) => [t.id, t.name])] },
        ]),
    {
      name: 'type', label: 'Type', type: 'select',
      options: Object.entries(TRANSFER_TYPES).filter(([k]) => !editing?.id || (k === 'release') === !editing.to_team_id),
    },
    { name: 'transfer_date', label: 'Date', type: 'date', required: true, max: todayInput() },
    { name: 'note', label: 'Note (public)', type: 'textarea', wide: true },
  ];

  const save = (v) =>
    run(
      () =>
        editing.id
          ? saveRow('transfers', { type: v.type, transfer_date: v.transfer_date, note: v.note || null }, editing.id)
          : recordTransfer({ p_player: v.player_id, p_to: v.to_team_id || null, p_date: v.transfer_date, p_type: v.type, p_note: v.note }),
      editing.id ? 'Transfer saved' : 'Transfer recorded and squad updated',
    );

  return (
    <>
      <AdminHead
        title="Transfers"
        action="Record transfer"
        onAction={() => setEditing({ player_id: '', to_team_id: '', type: 'permanent', transfer_date: todayInput(), note: '' })}
      />
      <AdminTable
        rows={data.transfers}
        empty="No transfers recorded."
        columns={[
          ['Date', (t) => formatDate(t.transfer_date)],
          ['Player', (t) => playerById.get(t.player_id)?.name],
          ['From', (t) => club(t.from_team_id)],
          ['To', (t) => club(t.to_team_id)],
          ['Type', (t) => TRANSFER_TYPES[t.type]],
        ]}
        actions={(t) => (
          <>
            <RowButton label={`Edit transfer of ${playerById.get(t.player_id)?.name}`} onClick={() => setEditing({ ...t, note: t.note ?? '' })}>Edit</RowButton>
            <RowButton label={`Undo transfer of ${playerById.get(t.player_id)?.name}`} danger onClick={() => setDeleting(t)}>Undo</RowButton>
          </>
        )}
      />
      {editing && (
        <FormModal
          title={editing.id ? 'Edit transfer' : 'Record transfer'}
          fields={fields}
          initial={editing}
          submitLabel={editing.id ? 'Save transfer' : 'Record transfer'}
          busy={busy}
          error={error}
          onSubmit={save}
          onClose={() => setEditing(null)}
        />
      )}
      {deleting && (
        <Confirm
          title="Undo this transfer?"
          message={`${playerById.get(deleting.player_id)?.name} returns to ${club(deleting.from_team_id)} and the record is deleted.`}
          confirmLabel="Undo transfer"
          busy={busy}
          error={error}
          onConfirm={() => run(() => deleteTransfer(deleting.id), 'Transfer undone')}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}
