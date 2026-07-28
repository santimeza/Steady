import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase, usernameToAuthEmail } from '../supabaseClient';
import { browserTimezone } from '../lib/dates';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async (userId) => {
    if (!userId) {
      setProfile(null);
      return;
    }
    const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single();
    if (!error) setProfile(data);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      loadProfile(data.session?.user?.id).finally(() => setLoading(false));
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      loadProfile(newSession?.user?.id);
    });

    return () => sub.subscription.unsubscribe();
  }, [loadProfile]);

  const signUp = useCallback(async ({ username, password, recoveryEmail, startingWeightLbs, unitPreference }) => {
    const timezone = browserTimezone();
    const { data, error } = await supabase.auth.signUp({
      email: usernameToAuthEmail(username),
      password,
      options: {
        data: {
          username,
          recovery_email: recoveryEmail || null,
          starting_weight_lbs: startingWeightLbs,
          unit_preference: unitPreference,
          timezone,
        },
      },
    });
    if (error) throw error;
    return data;
  }, []);

  const signIn = useCallback(async ({ username, password }) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: usernameToAuthEmail(username),
      password,
    });
    if (error) throw error;
    return data;
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  // Login is by username, not email, so Supabase's built-in
  // resetPasswordForEmail (which looks up auth.users by email) can't be used
  // directly. Instead this calls a small edge function that looks up the
  // profile's recovery_email by username and sends the reset link there.
  // See supabase/functions/request-password-reset. Always resolves the same
  // way regardless of whether the username/email exist, so this can't be
  // used to probe for registered usernames.
  const requestPasswordReset = useCallback(async (username) => {
    await supabase.functions.invoke('request-password-reset', {
      body: { username, redirectTo: `${window.location.origin}/reset-password` },
    });
  }, []);

  const refreshProfile = useCallback(() => loadProfile(session?.user?.id), [loadProfile, session]);

  const value = {
    session,
    user: session?.user ?? null,
    profile,
    loading,
    signUp,
    signIn,
    signOut,
    requestPasswordReset,
    refreshProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
