import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from './supabase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined); // undefined = still checking
  const [account, setAccount] = useState({ userId: null, profile: null, error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!supabase) {
      setSession(null);
      return undefined;
    }
    // Fires INITIAL_SESSION immediately. Keep this callback synchronous:
    // awaiting Supabase calls inside it can deadlock the auth client.
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = session?.user.id ?? null;

  useEffect(() => {
    if (!userId) return undefined;
    let active = true;
    supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .single()
      .then(({ data, error }) => {
        if (active) setAccount({ userId, profile: data, error: error?.message ?? null });
      });
    return () => {
      active = false;
    };
  }, [userId, attempt]);

  const current = account.userId === userId ? account : null;
  const value = {
    session,
    userId,
    profile: userId ? current?.profile ?? null : null,
    loading: session === undefined || Boolean(userId && !current),
    error: userId ? current?.error ?? null : null,
    retry: () => {
      setAccount({ userId: null, profile: null, error: null });
      setAttempt((n) => n + 1);
    },
    signIn: async (email, password) => {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.message);
    },
    signOut: () => supabase.auth.signOut(),
    changePassword: async (password) => {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw new Error(error.message);
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
