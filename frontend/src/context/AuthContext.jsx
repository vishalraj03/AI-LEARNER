import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';

const AuthContext = createContext(null);

function mapProfile(authUser, profileRow) {
  if (!authUser) return null;
  return {
    id: authUser.id,
    email: authUser.email || profileRow?.email || '',
    fullName:
      profileRow?.full_name ||
      authUser.user_metadata?.full_name ||
      authUser.email?.split('@')[0] ||
      'Speaker',
    role: profileRow?.role || '',
    targetWpm: profileRow?.target_wpm ?? 145,
    speakingGoal: profileRow?.speaking_goal || 'Executive & Keynote Clarity',
    storeAudioConsent: profileRow?.store_audio_consent ?? true,
    autoDeleteDays: profileRow?.auto_delete_days || '30',
    weeklyDigest: profileRow?.weekly_digest ?? true,
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadUserProfile = useCallback(async (authUser) => {
    if (!authUser || !supabase) {
      setUser(null);
      return;
    }

    const { data: profileRow } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authUser.id)
      .maybeSingle();

    setUser(mapProfile(authUser, profileRow));
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return undefined;
    }

    let isMounted = true;

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!isMounted) return;
      if (session?.user) {
        await loadUserProfile(session.user);
      } else {
        setUser(null);
      }
      if (isMounted) setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        await loadUserProfile(session.user);
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [loadUserProfile]);

  const requireSupabase = () => {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error(
        'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to frontend/.env.'
      );
    }
  };

  const login = async ({ email, password }) => {
    requireSupabase();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw error;
    if (data.user) {
      await loadUserProfile(data.user);
    }
    return data;
  };

  const signup = async ({ fullName, email, password }) => {
    requireSupabase();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
        },
      },
    });
    if (error) throw error;
    if (data.user && data.session) {
      await loadUserProfile(data.user);
    }
    return {
      user: data.user,
      needsEmailConfirmation: Boolean(data.user && !data.session),
    };
  };

  const requestPasswordReset = async (email) => {
    requireSupabase();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/login`,
    });
    if (error) throw error;
    return { ok: true };
  };

  const updateProfile = async (updates) => {
    requireSupabase();
    if (!user?.id) throw new Error('No authenticated user.');

    const payload = {
      id: user.id,
      email: user.email,
      full_name: updates.fullName ?? user.fullName,
      role: updates.role ?? user.role,
      target_wpm: updates.targetWpm ?? user.targetWpm,
      speaking_goal: updates.speakingGoal ?? user.speakingGoal,
      store_audio_consent: updates.storeAudioConsent ?? user.storeAudioConsent,
      auto_delete_days: updates.autoDeleteDays ?? user.autoDeleteDays,
      weekly_digest: updates.weeklyDigest ?? user.weeklyDigest,
    };

    const { data, error } = await supabase
      .from('profiles')
      .upsert(payload, { onConflict: 'id' })
      .select()
      .single();

    if (error) throw error;

    setUser((prev) => (prev ? { ...prev, ...updates, ...mapProfile({ id: prev.id, email: prev.email }, data) } : prev));
    return data;
  };

  const logout = async () => {
    if (supabase) {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    }
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        isSupabaseConfigured,
        login,
        signup,
        requestPasswordReset,
        updateProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
