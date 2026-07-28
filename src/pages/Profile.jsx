import { useState } from 'react';
import { supabase } from '../supabaseClient';
import { useAuth } from '../contexts/AuthContext';
import { formatWeight } from '../lib/weightMath';

export default function Profile() {
  const { profile, refreshProfile } = useAuth();
  const [saving, setSaving] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState(profile?.recovery_email || '');

  if (!profile) return <p className="eyebrow px-4 py-8">Loading…</p>;

  const update = async (fields) => {
    setSaving(true);
    await supabase.from('profiles').update(fields).eq('id', profile.id);
    await refreshProfile();
    setSaving(false);
    setSavedFlash(true);
    setTimeout(() => setSavedFlash(false), 1500);
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      <h1 className="font-display text-3xl text-blueprint-dark">Profile & settings</h1>
      {savedFlash && <p className="text-progress-green text-sm font-semibold">Saved ✓</p>}

      <div className="site-card space-y-3">
        <p className="eyebrow">Account</p>
        <p>
          <span className="font-semibold">Username:</span> @{profile.username}
        </p>
        <p className="text-sm text-ink/75">
          Starting weight: {formatWeight(profile.starting_weight_lbs, profile.unit_preference)} (all-time reference point)
        </p>
      </div>

      <div className="site-card space-y-3">
        <p className="eyebrow">Display unit</p>
        <div className="flex gap-2">
          {['lbs', 'kg'].map((u) => (
            <button
              key={u}
              className={`flex-1 rounded-sm border px-3 py-2 text-sm font-semibold uppercase transition-colors ${
                profile.unit_preference === u ? 'bg-blueprint text-paper border-blueprint' : 'border-line hover:border-blueprint'
              }`}
              onClick={() => update({ unit_preference: u })}
              disabled={saving}
            >
              {u}
            </button>
          ))}
        </div>
        <p className="text-xs text-ink/70">Changes how numbers are shown to you. Stored data is never altered.</p>
      </div>

      <div className="site-card space-y-3">
        <p className="eyebrow">Visibility</p>
        <div className="flex gap-2">
          {[
            { key: 'private', label: 'Private' },
            { key: 'public', label: 'Public' },
          ].map((v) => (
            <button
              key={v.key}
              className={`flex-1 rounded-sm border px-3 py-2 text-sm font-semibold transition-colors ${
                profile.visibility === v.key ? 'bg-blueprint text-paper border-blueprint' : 'border-line hover:border-blueprint'
              }`}
              onClick={() => update({ visibility: v.key })}
              disabled={saving}
            >
              {v.label}
            </button>
          ))}
        </div>

        {profile.visibility === 'public' && (
          <div className="pt-2">
            <p className="text-sm font-semibold mb-2">What others see on your public profile</p>
            <div className="flex gap-2">
              <button
                className={`flex-1 rounded-sm border px-3 py-2 text-sm transition-colors ${
                  profile.public_display === 'numbers' ? 'bg-blueprint text-paper border-blueprint' : 'border-line hover:border-blueprint'
                }`}
                onClick={() => update({ public_display: 'numbers' })}
                disabled={saving}
              >
                Numbers & progress
              </button>
              <button
                className={`flex-1 rounded-sm border px-3 py-2 text-sm transition-colors ${
                  profile.public_display === 'progress_only' ? 'bg-blueprint text-paper border-blueprint' : 'border-line hover:border-blueprint'
                }`}
                onClick={() => update({ public_display: 'progress_only' })}
                disabled={saving}
              >
                Progress only (no raw numbers)
              </button>
            </div>
            <p className="text-xs text-ink/70 mt-2">Streak and achievements are always shown alongside either option.</p>
          </div>
        )}
      </div>

      <div className="site-card space-y-3">
        <p className="eyebrow">Recovery email</p>
        <p className="text-xs text-ink/70">Only used to send a password reset link. No marketing, no other use.</p>
        <div className="flex gap-2">
          <input
            type="email"
            className="input-field"
            value={recoveryEmail}
            onChange={(e) => setRecoveryEmail(e.target.value)}
            placeholder="you@example.com"
          />
          <button className="btn-secondary" onClick={() => update({ recovery_email: recoveryEmail || null })} disabled={saving}>
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
