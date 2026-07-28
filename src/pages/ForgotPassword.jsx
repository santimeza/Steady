import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import AuthLogo from '../components/Layout/AuthLogo';

export default function ForgotPassword() {
  const { requestPasswordReset } = useAuth();
  const [username, setUsername] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    await requestPasswordReset(username);
    setBusy(false);
    setSent(true);
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <AuthLogo />
        <div className="site-card space-y-4">
        <div>
          <p className="eyebrow">Account recovery</p>
          <h1 className="font-display text-3xl text-blueprint-dark">Forgot password</h1>
        </div>

        {sent ? (
          <p className="text-sm text-ink/85">
            If that username has a recovery email on file, a reset link is on its way there now. No recovery
            email on the account? There's no way to recover it — you'll need to create a new one.
          </p>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold mb-1" htmlFor="username">
                Username
              </label>
              <input id="username" className="input-field" value={username} onChange={(e) => setUsername(e.target.value)} required />
            </div>
            <button className="btn-primary w-full" disabled={busy}>
              {busy ? 'Sending…' : 'Send reset link'}
            </button>
          </form>
        )}

        <p className="text-sm text-center">
          <Link to="/login" className="text-blueprint-dark font-semibold">
            Back to log in
          </Link>
        </p>
      </div>
      </div>
    </div>
  );
}
