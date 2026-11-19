import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { Session, User, AuthError } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { supabase } from '../lib/supabase';

WebBrowser.maybeCompleteAuthSession();

export function makeRedirectUri(options: { scheme?: string; path?: string } = {}): string {
  const scheme = options.scheme || 'com.metrix.app';
  const path = options.path ? options.path.replace(/^\//, '') : '';
  return `${scheme}://${path}`;
}

export interface SignUpParams {
  email: string;
  password: string;
  options?: {
    data?: {
      display_name?: string;
      full_name?: string;
    };
  };
}

export interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signInWithPassword: (email: string, password: string) => Promise<{ data: { user: User | null; session: Session | null }; error: AuthError | null }>;
  signUp: (params: SignUpParams) => Promise<{ data: { user: User | null; session: Session | null }; error: AuthError | null }>;
  signOut: () => Promise<{ error: AuthError | null }>;
  resetPasswordForEmail: (email: string) => Promise<{ data: unknown; error: AuthError | null }>;
  signInWithGoogle: () => Promise<{ data: unknown; error: AuthError | Error | null }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session: initialSession } }) => {
      setSession(initialSession);
      setUser(initialSession?.user ?? null);
      setLoading(false);
    });

    // Listen to auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, currentSession) => {
      setSession(currentSession);
      setUser(currentSession?.user ?? null);
      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const signInWithPassword = useCallback(async (email: string, password: string) => {
    setLoading(true);
    const result = await supabase.auth.signInWithPassword({ email, password });
    if (result.data.session) {
      setSession(result.data.session);
      setUser(result.data.user);
    }
    setLoading(false);
    return result;
  }, []);

  const signUp = useCallback(async (params: SignUpParams) => {
    setLoading(true);
    const result = await supabase.auth.signUp(params);
    if (result.data.session) {
      setSession(result.data.session);
      setUser(result.data.user);
    }
    setLoading(false);
    return result;
  }, []);

  const signOut = useCallback(async () => {
    setLoading(true);
    const result = await supabase.auth.signOut();
    setSession(null);
    setUser(null);
    setLoading(false);
    return result;
  }, []);

  const resetPasswordForEmail = useCallback(async (email: string) => {
    const redirectUrl = makeRedirectUri({
      scheme: 'com.metrix.app',
      path: 'auth/callback',
    });
    return supabase.auth.resetPasswordForEmail(email, {
      redirectTo: redirectUrl,
    });
  }, []);

  const signInWithGoogle = useCallback(async () => {
    try {
      const redirectUri = makeRedirectUri({
        scheme: 'com.metrix.app',
        path: 'auth/callback',
      });

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: redirectUri,
          skipBrowserRedirect: true,
        },
      });

      if (error) {
        return { data: null, error };
      }

      if (data?.url) {
        const result = await WebBrowser.openAuthSessionAsync(data.url, redirectUri);
        if (result.type === 'success' && result.url) {
          const parsed = Linking.parse(result.url);
          if (parsed.queryParams?.code) {
            const { data: sessionData, error: sessionError } =
              await supabase.auth.exchangeCodeForSession(String(parsed.queryParams.code));
            return { data: sessionData, error: sessionError };
          }
        }
      }

      return { data, error: null };
    } catch (err) {
      return { data: null, error: err instanceof Error ? err : new Error(String(err)) };
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        signInWithPassword,
        signUp,
        signOut,
        resetPasswordForEmail,
        signInWithGoogle,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export default useAuth;
