import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signUp: (email: string, password: string, username: string) => Promise<{ error: string | null }>;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUpWithPhone: (phone: string, username: string) => Promise<{ error: string | null }>;
  verifyOtp: (phone: string, token: string, username: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  checkUsername: (username: string) => Promise<{ taken: boolean; suggestions: string[] }>;
}

const AuthContext = createContext<AuthContextType | null>(null);

// Generate username suggestions when chosen name is taken
function generateSuggestions(base: string): string[] {
  const cleaned = base.replace(/[^a-zA-Z0-9_]/g, '').toLowerCase();
  const year = new Date().getFullYear();
  const rand = () => Math.floor(Math.random() * 900) + 100;
  return [
    `${cleaned}${rand()}`,
    `${cleaned}_trader`,
    `${cleaned}${year}`,
    `the_${cleaned}`,
    `${cleaned}_fx`,
  ].slice(0, 4);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Check if username is already taken in leaderboard_entries
  const checkUsername = async (username: string): Promise<{ taken: boolean; suggestions: string[] }> => {
    const { data } = await supabase
      .from('leaderboard_entries')
      .select('username')
      .ilike('username', username)
      .maybeSingle();

    if (data) {
      return { taken: true, suggestions: generateSuggestions(username) };
    }
    return { taken: false, suggestions: [] };
  };

  const signUp = async (email: string, password: string, username: string) => {
    // Check username availability first
    const { taken } = await checkUsername(username);
    if (taken) {
      return { error: `USERNAME_TAKEN:${username}` }; // special prefix so AuthPage can parse it
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { username } },
    });

    if (error) return { error: error.message };

    if (data.user) {
      await supabase.from('wallets').insert({
        user_id: data.user.id,
        balance: 10000,
        total_deposited: 10000,
        loans: 0,
      });

      await supabase.from('leaderboard_entries').insert({
        user_id: data.user.id,
        username,
        total_pnl: 0,
        win_rate: 0,
        total_trades: 0,
      });

      await supabase.from('watchlist').insert([
        { user_id: data.user.id, symbol: 'AAPL', asset_type: 'stock' },
        { user_id: data.user.id, symbol: 'BTC', asset_type: 'crypto' },
        { user_id: data.user.id, symbol: 'EUR/USD', asset_type: 'forex' },
      ]);
    }

    return { error: null };
  };

  // Phone OTP signup — step 1: send OTP
  const signUpWithPhone = async (phone: string, username: string) => {
    const { taken } = await checkUsername(username);
    if (taken) return { error: `USERNAME_TAKEN:${username}` };

    const { error } = await supabase.auth.signInWithOtp({ phone });
    if (error) return { error: error.message };
    return { error: null };
  };

  // Phone OTP signup — step 2: verify OTP and complete setup
  const verifyOtp = async (phone: string, token: string, username: string) => {
    const { data, error } = await supabase.auth.verifyOtp({
      phone,
      token,
      type: 'sms',
    });

    if (error) return { error: error.message };

    if (data.user) {
      // Update user metadata with username
      await supabase.auth.updateUser({ data: { username } });

      // Create wallet + leaderboard (ignore errors if already exist)
      await supabase.from('wallets').upsert({
        user_id: data.user.id,
        balance: 10000,
        total_deposited: 10000,
        loans: 0,
      });

      await supabase.from('leaderboard_entries').upsert({
        user_id: data.user.id,
        username,
        total_pnl: 0,
        win_rate: 0,
        total_trades: 0,
      });

      await supabase.from('watchlist').upsert([
        { user_id: data.user.id, symbol: 'AAPL', asset_type: 'stock' },
        { user_id: data.user.id, symbol: 'BTC', asset_type: 'crypto' },
        { user_id: data.user.id, symbol: 'EUR/USD', asset_type: 'forex' },
      ]);
    }

    return { error: null };
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error ? error.message : null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ user, loading, signUp, signIn, signUpWithPhone, verifyOtp, signOut, checkUsername }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}