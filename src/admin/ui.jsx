import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useLeague } from '../lib/LeagueContext';
import { Empty } from '../components/State';

const ToastContext = createContext(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const [message, setMessage] = useState('');
  useEffect(() => {
    if (!message) return undefined;
    const timer = setTimeout(() => setMessage(''), 3500);
    return () => clearTimeout(timer);
  }, [message]);
  return (
    <ToastContext.Provider value={setMessage}>
      {children}
      <div aria-live="polite">{message && <div className="toast">{message}</div>}</div>
    </ToastContext.Provider>
  );
}

/** Runs a write, reloads league data, and reports success or failure. */
export function useAction() {
  const { reload } = useLeague();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = useCallback(
    async (task, success) => {
      setBusy(true);
      setError('');
      try {
        await task();
        await reload();
        toast(success);
        return true;
      } catch (e) {
        setError(e.message);
        return false;
      } finally {
        setBusy(false);
      }
    },
    [reload, toast],
  );
  return { run, busy, error };
}

export function Modal({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog ref={ref} aria-label={title} onCancel={(e) => { e.preventDefault(); onClose(); }}>
      <h2>{title}</h2>
      {children}
    </dialog>
  );
}

export function Field({ field, value, onChange }) {
  const { name, label, type = 'text', options, wide, ...rest } = field;
  const className = wide ? 'field wide' : 'field';
  if (type === 'checkbox') {
    return (
      <label className={wide ? 'check wide' : 'check'}>
        <input type="checkbox" name={name} checked={Boolean(value)} onChange={(e) => onChange(name, e.target.checked)} />
        {label}
      </label>
    );
  }
  const common = { name, value: value ?? '', onChange: (e) => onChange(name, e.target.value), ...rest };
  return (
    <label className={className}>
      <span>{label}</span>
      {type === 'select' ? (
        <select {...common}>
          {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
        </select>
      ) : type === 'textarea' ? (
        <textarea rows={5} {...common} />
      ) : (
        <input type={type} {...common} />
      )}
    </label>
  );
}

/** Modal form. `onSubmit` receives the values and returns true to close. */
export function FormModal({ title, fields, initial, submitLabel, busy, error, onSubmit, onClose, children }) {
  const [values, setValues] = useState(initial);
  const [tried, setTried] = useState(false);
  const change = (name, value) => setValues((v) => ({ ...v, [name]: value }));
  const submit = async (e) => {
    e.preventDefault();
    setTried(true);
    if (await onSubmit(values)) onClose();
  };
  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={submit}>
        <div className="form-grid">
          {fields.map((f) => <Field key={f.name} field={f} value={values[f.name]} onChange={change} />)}
          {children?.(values, change)}
        </div>
        {tried && error && <p className="form-error" role="alert">{error}</p>}
        <div className="form-actions">
          <button type="button" className="button ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="button" disabled={busy}>{busy ? 'Saving…' : submitLabel}</button>
        </div>
      </form>
    </Modal>
  );
}

export function Confirm({ title, message, confirmLabel, busy, error, onConfirm, onClose }) {
  const [tried, setTried] = useState(false);
  return (
    <Modal title={title} onClose={onClose}>
      <p>{message}</p>
      {tried && error && <p className="form-error" role="alert">{error}</p>}
      <div className="form-actions">
        <button type="button" className="button ghost" onClick={onClose}>Cancel</button>
        <button type="button" className="button danger" disabled={busy} onClick={async () => { setTried(true); if (await onConfirm()) onClose(); }}>
          {busy ? 'Working…' : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

export function AdminHead({ title, action, onAction, disabled }) {
  return (
    <div className="admin-head">
      <h1>{title}</h1>
      {action && <button type="button" className="button" onClick={onAction} disabled={disabled}>{action}</button>}
    </div>
  );
}

/** columns: [header, render(row)]; actions(row) renders buttons. */
export function AdminTable({ columns, rows, actions, empty }) {
  if (!rows.length) return <Empty>{empty}</Empty>;
  return (
    <div className="table-scroll admin-table">
      <table className="table">
        <thead>
          <tr>
            {columns.map(([h]) => <th scope="col" key={h} className="left">{h}</th>)}
            <th scope="col"><span className="skip">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              {columns.map(([h, render]) => <td key={h} className="left" data-label={h}>{render(row)}</td>)}
              <td><div className="row-actions">{actions(row)}</div></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function RowButton({ children, label, danger, ...props }) {
  return (
    <button type="button" className={`button small ${danger ? 'danger' : 'ghost'}`} aria-label={label} {...props}>
      {children}
    </button>
  );
}
