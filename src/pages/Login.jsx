import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import AuthLogo from '../components/Layout/AuthLogo';

export default function Login() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await signIn({ username, password });
      navigate('/');
    } catch (err) {
      setError('Wrong username or password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <AuthLogo />
        <form onSubmit={submit} className="site-card space-y-4">
        <div>
          <p className="eyebrow">Welcome back</p>
          <h1 className="font-display text-3xl text-blueprint-dark">Log in</h1>
        </div>

        {error && <p className="text-alert text-sm">{error}</p>}

        <div>
          <label className="block text-sm font-semibold mb-1" htmlFor="username">
            Username
          </label>
          <input id="username" className="input-field" value={username} onChange={(e) => setUsername(e.target.value)} required />
        </div>

        <div>
          <label className="block text-sm font-semibold mb-1" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            type="password"
            className="input-field"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <button className="btn-primary w-full" disabled={busy}>
          {busy ? 'Logging in…' : 'Log in'}
        </button>

        <div className="flex justify-between text-sm">
          <Link to="/signup" className="text-blueprint-dark font-semibold">
            Create account
          </Link>
          <Link to="/forgot-password" className="text-ink/75">
            Forgot password?
          </Link>
        </div>
      </form>
      </div>
    </div>
  );
}
