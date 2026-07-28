import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { displayToLbs } from '../lib/weightMath';
import AuthLogo from '../components/Layout/AuthLogo';

export default function Signup() {
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    username: '',
    password: '',
    recoveryEmail: '',
    startingWeight: '',
    unitPreference: 'lbs',
  });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    if (form.username.length < 3) return setError('Username needs to be at least 3 characters.');
    if (form.password.length < 8) return setError('Password needs to be at least 8 characters.');
    const startingWeightLbs = displayToLbs(form.startingWeight, form.unitPreference);
    if (!startingWeightLbs || startingWeightLbs <= 0) return setError('Enter a starting weight to get going.');

    setBusy(true);
    try {
      await signUp({
        username: form.username,
        password: form.password,
        recoveryEmail: form.recoveryEmail || null,
        startingWeightLbs,
        unitPreference: form.unitPreference,
      });
      navigate('/');
    } catch (err) {
      setError(err.message === 'User already registered' ? 'That username is taken.' : err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-sm">
        <AuthLogo />
        <form onSubmit={submit} className="site-card space-y-4">
        <div>
          <p className="eyebrow">Create account</p>
          <h1 className="font-display text-3xl text-blueprint-dark">Start tracking</h1>
        </div>

        {error && <p className="text-alert text-sm">{error}</p>}

        <div>
          <label className="block text-sm font-semibold mb-1" htmlFor="username">
            Username
          </label>
          <input id="username" className="input-field" value={form.username} onChange={update('username')} required />
        </div>

        <div>
          <label className="block text-sm font-semibold mb-1" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            type="password"
            className="input-field"
            value={form.password}
            onChange={update('password')}
            required
            minLength={8}
          />
        </div>

        <div>
          <label className="block text-sm font-semibold mb-1" htmlFor="recoveryEmail">
            Recovery email <span className="font-normal text-ink/70">(optional)</span>
          </label>
          <input
            id="recoveryEmail"
            type="email"
            className="input-field"
            value={form.recoveryEmail}
            onChange={update('recoveryEmail')}
            placeholder="Only used if you forget your password"
          />
        </div>

        <div className="flex gap-3">
          <div className="flex-1">
            <label className="block text-sm font-semibold mb-1" htmlFor="startingWeight">
              Starting weight
            </label>
            <input
              id="startingWeight"
              type="number"
              step="0.1"
              className="input-field"
              value={form.startingWeight}
              onChange={update('startingWeight')}
              required
            />
          </div>
          <div className="w-28">
            <label className="block text-sm font-semibold mb-1" htmlFor="unit">
              Unit
            </label>
            <select id="unit" className="input-field" value={form.unitPreference} onChange={update('unitPreference')}>
              <option value="lbs">lbs</option>
              <option value="kg">kg</option>
            </select>
          </div>
        </div>

        <button className="btn-primary w-full" disabled={busy}>
          {busy ? 'Creating…' : 'Create account'}
        </button>

        <p className="text-sm text-center text-ink/75">
          Already have an account?{' '}
          <Link to="/login" className="text-blueprint-dark font-semibold">
            Log in
          </Link>
        </p>
      </form>
      </div>
    </div>
  );
}
