import { useState } from 'react';
import { deleteRow, saveRow } from '../lib/api';
import { formatDate, formatDay, NEWS_CATEGORIES } from '../lib/format';
import { useLeague } from '../lib/LeagueContext';
import { AdminHead, AdminTable, Confirm, FormModal, RowButton, useAction } from './ui';

const BLANK = { title: '', category: 'announcement', excerpt: '', body: '', fixture_id: '', published: false };

export default function NewsAdmin() {
  const { data, recent, teamById } = useLeague();
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const { run, busy, error } = useAction();

  const matches = recent.map((f) => [f.id, `${formatDay(f.kickoff)}: ${teamById.get(f.home_team_id)?.name} v ${teamById.get(f.away_team_id)?.name}`]);
  // Keep a linked match from an earlier season selectable.
  if (editing?.fixture_id && !matches.some(([id]) => id === editing.fixture_id)) matches.push([editing.fixture_id, 'Linked match']);

  const fields = [
    { name: 'title', label: 'Headline', required: true, maxLength: 140, wide: true },
    { name: 'category', label: 'Category', type: 'select', options: Object.entries(NEWS_CATEGORIES) },
    { name: 'fixture_id', label: 'Linked match (optional)', type: 'select', options: [['', 'None'], ...matches] },
    { name: 'excerpt', label: 'Summary shown on cards', required: true, maxLength: 220, wide: true },
    { name: 'body', label: 'Article (leave a blank line between paragraphs)', type: 'textarea', required: true, wide: true, rows: 10 },
    { name: 'published', label: 'Publish to the website', type: 'checkbox', wide: true },
  ];

  const save = (v) =>
    run(async () => {
      const values = {
        title: v.title.trim(), category: v.category, excerpt: v.excerpt.trim(), body: v.body.trim(),
        fixture_id: v.fixture_id || null, published: v.published,
      };
      // Date the article from when it first goes live.
      if (v.published && !editing.published) values.published_at = new Date().toISOString();
      await saveRow('news', values, editing.id);
    }, v.published ? 'Article published' : 'Draft saved');

  return (
    <>
      <AdminHead title="News" action="Write article" onAction={() => setEditing(BLANK)} />
      <AdminTable
        rows={data.news}
        empty="No articles yet."
        columns={[
          ['Headline', (n) => n.title],
          ['Category', (n) => NEWS_CATEGORIES[n.category]],
          ['Status', (n) => (n.published ? `Published ${formatDate(n.published_at)}` : <span className="draft">Draft</span>)],
        ]}
        actions={(n) => (
          <>
            <RowButton label={`Edit ${n.title}`} onClick={() => setEditing({ ...n, fixture_id: n.fixture_id ?? '' })}>Edit</RowButton>
            <RowButton label={`Delete ${n.title}`} danger onClick={() => setDeleting(n)}>Delete</RowButton>
          </>
        )}
      />
      {editing && (
        <FormModal
          title={editing.id ? 'Edit article' : 'Write article'}
          fields={fields}
          initial={editing}
          submitLabel="Save article"
          busy={busy}
          error={error}
          onSubmit={save}
          onClose={() => setEditing(null)}
        />
      )}
      {deleting && (
        <Confirm
          title="Delete article?"
          message={deleting.title}
          confirmLabel="Delete article"
          busy={busy}
          error={error}
          onConfirm={() => run(() => deleteRow('news', deleting.id), 'Article deleted')}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}
