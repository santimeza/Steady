import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import AuthLogo from '../components/Layout/AuthLogo';

export default function ResetPassword() {
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) return setError('Password needs to be at least 8 characters.');
    setBusy(true);
    // Supabase's recovery link already establishes a temporary session via
    // the URL hash before this page renders, so updateUser works directly.
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (updateError) return setError(updateError.message);
    setDone(true);
    setTimeout(() => navigate('/'), 1500);
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <AuthLogo />
        <div className="site-card space-y-4">
        <div>
          <p className="eyebrow">Account recovery</p>
          <h1 className="font-display text-3xl text-blueprint-dark">Set a new password</h1>
        </div>

        {done ? (
          <p className="text-sm text-progress-green font-semibold">Password updated — taking you to your dashboard…</p>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            {error && <p className="text-alert text-sm">{error}</p>}
            <div>
              <label className="block text-sm font-semibold mb-1" htmlFor="password">
                New password
              </label>
              <input
                id="password"
                type="password"
                className="input-field"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                required
              />
            </div>
            <button className="btn-primary w-full" disabled={busy}>
              {busy ? 'Saving…' : 'Save new password'}
            </button>
          </form>
        )}
      </div>
      </div>
    </div>
  );
}
