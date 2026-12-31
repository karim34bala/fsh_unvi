import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { DEMO_USERS } from '../lib/sampleData';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [demoMode, setDemoMode] = useState(!isSupabaseConfigured);

  const loadProfile = useCallback(async (user) => {
    if (!user || !supabase) {
      setProfile(null);
      return;
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('id, email, full_name, role, department, department_code, specialty, grade, matricule, avatar_url, created_at')
      .eq('id', user.id)
      .single();

    if (error || !data) {
      setProfile({
        id: user.id,
        email: user.email,
        full_name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'مستخدم',
        role: 'student',
        department: user.user_metadata?.department || 'العلوم الإنسانية',
        avatar_url: null,
      });
      return;
    }

    setProfile(data);
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setProfile(DEMO_USERS[0]);
      setDemoMode(true);
      setLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(async ({ data: { session: initialSession } }) => {
      if (!mounted) return;
      setSession(initialSession);
      if (initialSession?.user) {
        await loadProfile(initialSession.user);
      }
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, newSession) => {
      if (!mounted) return;
      setSession(newSession);
      if (newSession?.user) {
        await loadProfile(newSession.user);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadProfile]);

  const signIn = async (email, password) => {
    if (demoMode || !supabase) {
      setProfile(DEMO_USERS[0]);
      return { error: null };
    }
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error };
  };

  const signInWithMatricule = async (matricule, password) => {
    if (demoMode || !supabase) {
      const student = DEMO_USERS.find((u) => u.role === 'student') || DEMO_USERS[0];
      setProfile({ ...student, matricule });
      return { error: null };
    }
    try {
      const response = await fetch('/api/auth/student-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ matricule, password }),
      });
      const result = await response.json();
      if (!response.ok || !result.session) {
        return { error: { message: result.error || 'تعذر تسجيل الدخول برقم التسجيل.' } };
      }
      const { error } = await supabase.auth.setSession(result.session);
      return { error };
    } catch (err) {
      return { error: { message: err.message || 'تعذر الاتصال بخادم تسجيل الدخول.' } };
    }
  };

  const signUp = async ({ email, password, fullName, department }) => {
    if (demoMode || !supabase) {
      return { error: null };
    }
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          department,
        },
      },
    });
    return { data, error };
  };

  const signOut = async () => {
    if (demoMode || !supabase) {
      return;
    }
    await supabase.auth.signOut();
    setProfile(null);
    setSession(null);
  };

  const refreshProfile = async () => {
    if (session?.user) {
      await loadProfile(session.user);
    }
  };

  const switchDemoRole = (role) => {
    if (!demoMode) return;
    const match = DEMO_USERS.find((u) => u.role === role) || DEMO_USERS[0];
    setProfile(match);
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user || (demoMode ? profile : null),
        profile,
        loading,
        demoMode,
        isSupabaseConfigured,
        signIn,
        signInWithMatricule,
        signUp,
        signOut,
        refreshProfile,
        switchDemoRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
