import { useState } from 'react';

export default function EntryForm({ unit, onSubmit }) {
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [justLogged, setJustLogged] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!value) return;
    setBusy(true);
    try {
      await onSubmit(value);
      setValue('');
      setJustLogged(true);
      setTimeout(() => setJustLogged(false), 2000);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex items-end gap-3">
      <div className="flex-1">
        <label htmlFor="weigh-in" className="block text-sm font-semibold mb-1">
          Log today's weigh-in
        </label>
        <div className="flex items-center gap-2">
          <input
            id="weigh-in"
            type="number"
            step="0.1"
            inputMode="decimal"
            className="input-field font-mono text-lg"
            placeholder={`Weight in ${unit}`}
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
          <span className="font-mono text-sm text-ink/70">{unit}</span>
        </div>
      </div>
      <button className="btn-primary" disabled={busy}>
        {busy ? 'Saving…' : justLogged ? 'Logged ✓' : 'Log it'}
      </button>
    </form>
  );
}
