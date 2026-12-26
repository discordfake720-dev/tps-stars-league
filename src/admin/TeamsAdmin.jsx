import { useState } from 'react';
import Crest from '../components/Crest';
import { deleteRow, removeLogo, saveRow, uploadLogo } from '../lib/api';
import { useLeague } from '../lib/LeagueContext';
import LogoPicker from './LogoPicker';
import { AdminHead, AdminTable, Confirm, FormModal, RowButton, useAction } from './ui';

const FIELDS = [
  { name: 'name', label: 'Team name', required: true, maxLength: 60 },
  { name: 'short_name', label: 'Short name (2-4 letters)', required: true, minLength: 2, maxLength: 4 },
  { name: 'manager_name', label: 'Manager' },
  { name: 'stadium', label: 'Home ground' },
  { name: 'founded', label: 'Founded (year)', type: 'number', min: 1800, max: 2200 },
  { name: 'about', label: 'About the club', type: 'textarea', wide: true },
  { name: 'featured', label: 'Feature on the homepage', type: 'checkbox' },
  { name: 'active', label: 'Active this season', type: 'checkbox' },
];

const BLANK = { name: '', short_name: '', manager_name: '', stadium: '', founded: '', about: '', featured: false, active: true, logo_url: null, file: null };

export default function TeamsAdmin() {
  const { data } = useLeague();
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const { run, busy, error } = useAction();

  const save = (v) =>
    run(async () => {
      const values = Object.fromEntries(FIELDS.map((f) => [f.name, v[f.name] === '' ? null : v[f.name]]));
      values.name = v.name.trim();
      values.short_name = v.short_name.trim().toUpperCase();
      values.founded = v.founded ? Number(v.founded) : null;
      const uploaded = v.file ? await uploadLogo(v.file) : null;
      values.logo_url = uploaded ?? v.logo_url;
      try {
        await saveRow('teams', values, editing.id);
      } catch (e) {
        if (uploaded) await removeLogo(uploaded);
        throw e;
      }
      if (editing.logo_url && editing.logo_url !== values.logo_url) await removeLogo(editing.logo_url);
    }, 'Team saved');

  const remove = () =>
    run(async () => {
      await deleteRow('teams', deleting.id);
      await removeLogo(deleting.logo_url);
    }, 'Team deleted');

  return (
    <>
      <AdminHead title="Teams" action="Add team" onAction={() => setEditing(BLANK)} />
      <AdminTable
        rows={data.teams}
        empty="No teams yet. Add your first team."
        columns={[
          ['Team', (t) => <span className="team-link"><Crest team={t} />{t.name}</span>],
          ['Manager', (t) => t.manager_name || '-'],
          ['Logo', (t) => (t.logo_url ? 'Uploaded' : 'Not added')],
          ['Players', (t) => data.players.filter((p) => p.team_id === t.id).length],
          ['Status', (t) => (t.active ? 'Active' : 'Inactive')],
        ]}
        actions={(t) => (
          <>
            <RowButton label={`Edit ${t.name}`} onClick={() => setEditing({ ...BLANK, ...t, founded: t.founded ?? '' })}>Edit</RowButton>
            <RowButton label={`Delete ${t.name}`} danger onClick={() => setDeleting(t)}>Delete</RowButton>
          </>
        )}
      />
      {editing && (
        <FormModal
          title={editing.id ? 'Edit team' : 'Add team'}
          fields={FIELDS}
          initial={editing}
          submitLabel="Save team"
          busy={busy}
          error={error}
          onSubmit={save}
          onClose={() => setEditing(null)}
        >
          {(values, change) => (
            <LogoPicker
              team={values}
              file={values.file}
              onFile={(file) => change('file', file)}
              onRemove={() => { change('file', null); change('logo_url', null); }}
            />
          )}
        </FormModal>
      )}
      {deleting && (
        <Confirm
          title={`Delete ${deleting.name}?`}
          message="Its players become free agents. A team that has fixtures cannot be deleted; mark it inactive instead."
          confirmLabel="Delete team"
          busy={busy}
          error={error}
          onConfirm={remove}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}
