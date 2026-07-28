import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase } from '../supabaseClient';
import { useAuth } from './AuthContext';

const TutorialContext = createContext(null);

export function TutorialProvider({ children }) {
  const { profile, refreshProfile } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [autoOpenChecked, setAutoOpenChecked] = useState(false);

  // Auto-open exactly once per account, the first time the profile loads
  // with has_completed_tutorial still false. Guarded so it doesn't reopen
  // on every profile refetch within the same session.
  useEffect(() => {
    if (!profile || autoOpenChecked) return;
    setAutoOpenChecked(true);
    if (!profile.has_completed_tutorial) {
      setIsOpen(true);
    }
  }, [profile, autoOpenChecked]);

  const open = useCallback(() => setIsOpen(true), []);

  const close = useCallback(async () => {
    setIsOpen(false);
    if (profile && !profile.has_completed_tutorial) {
      await supabase.from('profiles').update({ has_completed_tutorial: true }).eq('id', profile.id);
      refreshProfile();
    }
  }, [profile, refreshProfile]);

  return <TutorialContext.Provider value={{ isOpen, open, close }}>{children}</TutorialContext.Provider>;
}

export function useTutorial() {
  const ctx = useContext(TutorialContext);
  if (!ctx) throw new Error('useTutorial must be used within TutorialProvider');
  return ctx;
}
