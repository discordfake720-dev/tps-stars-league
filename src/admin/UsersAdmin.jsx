import { useCallback, useEffect, useState } from 'react';
import { ErrorState, Loading } from '../components/State';
import { listUsers, manageUser, saveRow } from '../lib/api';
import { useAuth } from '../lib/AuthContext';
import { ROLES } from '../lib/permissions';
import { AdminHead, AdminTable, Confirm, FormModal, RowButton, useAction } from './ui';

const roleField = { name: 'role', label: 'Permission', type: 'select', options: Object.entries(ROLES) };
const passwordField = { name: 'password', label: 'Temporary password (10+ characters)', type: 'password', minLength: 10, required: true, autoComplete: 'new-password' };

export default function UsersAdmin() {
  const { userId } = useAuth();
  const [users, setUsers] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [dialog, setDialog] = useState(null); // { type, user? }
  const { run, busy, error } = useAction();

  const load = useCallback(async () => {
    try {
      setUsers(await listUsers());
      setLoadError('');
    } catch (e) {
      setLoadError(e.message);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const act = async (task, message) => {
    const ok = await run(task, message);
    await load();
    return ok;
  };
  const close = () => setDialog(null);

  if (loadError) return <ErrorState message={loadError} onRetry={load} />;
  if (!users) return <Loading label="Loading accounts" />;

  return (
    <>
      <AdminHead title="Users" action="Add user" onAction={() => setDialog({ type: 'create' })} />
      <p>Administrators can change everything. Editors can manage fixtures, results and news.</p>
      <AdminTable
        rows={users}
        empty="No accounts."
        columns={[
          ['Name', (u) => u.full_name || '-'],
          ['Email', (u) => u.email],
          ['Permission', (u) => ROLES[u.role]],
        ]}
        actions={(u) => (
          <>
            <RowButton label={`Edit ${u.email}`} onClick={() => setDialog({ type: 'edit', user: u })}>Edit</RowButton>
            <RowButton label={`Set password for ${u.email}`} onClick={() => setDialog({ type: 'password', user: u })}>Password</RowButton>
            <RowButton label={`Delete ${u.email}`} danger disabled={u.id === userId} onClick={() => setDialog({ type: 'delete', user: u })}>Delete</RowButton>
          </>
        )}
      />
      {dialog?.type === 'create' && (
        <FormModal
          title="Add user"
          fields={[
            { name: 'full_name', label: 'Name', required: true },
            { name: 'email', label: 'Email', type: 'email', required: true },
            passwordField,
            roleField,
          ]}
          initial={{ full_name: '', email: '', password: '', role: 'editor' }}
          submitLabel="Create account"
          busy={busy}
          error={error}
          onSubmit={(v) => act(() => manageUser({ action: 'create', ...v }), 'Account created')}
          onClose={close}
        />
      )}
      {dialog?.type === 'edit' && (
        <FormModal
          title={`Edit ${dialog.user.email}`}
          // You cannot change your own permission, so you can't lock yourself out.
          fields={[{ name: 'full_name', label: 'Name' }, ...(dialog.user.id === userId ? [] : [roleField])]}
          initial={{ full_name: dialog.user.full_name, role: dialog.user.role }}
          submitLabel="Save user"
          busy={busy}
          error={error}
          onSubmit={(v) => act(() => saveRow('users', v, dialog.user.id), 'User saved')}
          onClose={close}
        />
      )}
      {dialog?.type === 'password' && (
        <FormModal
          title={`New password for ${dialog.user.email}`}
          fields={[passwordField]}
          initial={{ password: '' }}
          submitLabel="Set password"
          busy={busy}
          error={error}
          onSubmit={(v) => act(() => manageUser({ action: 'reset_password', userId: dialog.user.id, password: v.password }), 'Password changed')}
          onClose={close}
        />
      )}
      {dialog?.type === 'delete' && (
        <Confirm
          title="Delete account?"
          message={`${dialog.user.email} will no longer be able to sign in.`}
          confirmLabel="Delete account"
          busy={busy}
          error={error}
          onConfirm={() => act(() => manageUser({ action: 'delete', userId: dialog.user.id }), 'Account deleted')}
          onClose={close}
        />
      )}
    </>
  );
}
