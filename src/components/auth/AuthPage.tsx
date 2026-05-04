import { useState, useEffect, useRef } from 'react';
import { TrendingUp, Eye, EyeOff, BarChart2, Shield, Zap, Phone, Mail, ChevronDown, Check, AlertCircle, RefreshCw, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';

// Popular country codes
const COUNTRY_CODES = [
  { code: '+91', flag: '🇮🇳', name: 'India' },
  { code: '+1', flag: '🇺🇸', name: 'USA' },
  { code: '+44', flag: '🇬🇧', name: 'UK' },
  { code: '+61', flag: '🇦🇺', name: 'Australia' },
  { code: '+971', flag: '🇦🇪', name: 'UAE' },
  { code: '+65', flag: '🇸🇬', name: 'Singapore' },
  { code: '+49', flag: '🇩🇪', name: 'Germany' },
  { code: '+33', flag: '🇫🇷', name: 'France' },
  { code: '+81', flag: '🇯🇵', name: 'Japan' },
  { code: '+86', flag: '🇨🇳', name: 'China' },
  { code: '+55', flag: '🇧🇷', name: 'Brazil' },
  { code: '+27', flag: '🇿🇦', name: 'South Africa' },
];

type AuthTab = 'login' | 'signup';
type SignupMethod = 'email' | 'phone';

export default function AuthPage() {
  const { signIn, signUp, signUpWithPhone, verifyOtp, checkUsername } = useAuth();

  const [tab, setTab] = useState<AuthTab>('login');
  const [signupMethod, setSignupMethod] = useState<SignupMethod>('email');

  // Email fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Phone fields
  const [selectedCountry, setSelectedCountry] = useState(COUNTRY_CODES[0]);
  const [showCountryDrop, setShowCountryDrop] = useState(false);
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [otpSent, setOtpSent] = useState(false);
  const [otpTimer, setOtpTimer] = useState(0);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Username
  const [username, setUsername] = useState('');
  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle');
  const [usernameSuggestions, setUsernameSuggestions] = useState<string[]>([]);

  // Status
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Forgot password
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotSent, setForgotSent] = useState(false);
  const [forgotError, setForgotError] = useState('');

  // Username debounce check
  useEffect(() => {
    if (!username || username.length < 3 || tab !== 'signup') {
      setUsernameStatus('idle');
      setUsernameSuggestions([]);
      return;
    }

    setUsernameStatus('checking');
    const timer = setTimeout(async () => {
      const { taken, suggestions } = await checkUsername(username);
      setUsernameStatus(taken ? 'taken' : 'available');
      setUsernameSuggestions(taken ? suggestions : []);
    }, 500);

    return () => clearTimeout(timer);
  }, [username, tab]);

  // OTP countdown timer
  useEffect(() => {
    if (otpTimer <= 0) return;
    const t = setInterval(() => setOtpTimer(p => p - 1), 1000);
    return () => clearInterval(t);
  }, [otpTimer]);

  const handleGoogleLogin = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
    if (error) setError(error.message);
  };

  // OTP input handling
  const handleOtpChange = (idx: number, val: string) => {
    if (!/^\d*$/.test(val)) return;
    const next = [...otp];
    next[idx] = val.slice(-1);
    setOtp(next);
    if (val && idx < 5) otpRefs.current[idx + 1]?.focus();
  };

  const handleOtpKeyDown = (idx: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[idx] && idx > 0) {
      otpRefs.current[idx - 1]?.focus();
    }
  };

  const sendOtp = async () => {
    if (!phone || phone.length < 7) { setError('Enter a valid phone number'); return; }
    if (!username || usernameStatus !== 'available') { setError('Choose a valid, available username first'); return; }
    setLoading(true);
    setError('');
    const fullPhone = `${selectedCountry.code}${phone.replace(/^0/, '')}`;
    const { error: err } = await signUpWithPhone(fullPhone, username);
    if (err) {
      if (err.startsWith('USERNAME_TAKEN:')) {
        setUsernameStatus('taken');
        setError('Username already taken. Pick one from the suggestions below.');
      } else {
        setError(err);
      }
    } else {
      setOtpSent(true);
      setOtpTimer(60);
      setSuccess(`OTP sent to ${selectedCountry.code} ${phone}`);
    }
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    if (tab === 'login') {
      const { error: err } = await signIn(email, password);
      if (err) setError(err);

    } else if (signupMethod === 'phone' && otpSent) {
      const token = otp.join('');
      if (token.length !== 6) { setError('Enter complete 6-digit OTP'); setLoading(false); return; }
      const fullPhone = `${selectedCountry.code}${phone.replace(/^0/, '')}`;
      const { error: err } = await verifyOtp(fullPhone, token, username);
      if (err) setError(err);
      else setSuccess('Account created! Welcome to FL Trader 🎉');

    } else if (signupMethod === 'email') {
      if (!username.trim()) { setError('Username is required'); setLoading(false); return; }
      if (usernameStatus === 'taken') { setError('Please choose a different username'); setLoading(false); return; }

      const { error: err } = await signUp(email, password, username);
      if (err) {
        if (err.startsWith('USERNAME_TAKEN:')) {
          setUsernameStatus('taken');
          setError('Username already taken. Pick one from the suggestions below.');
        } else {
          setError(err);
        }
      } else {
        setSuccess('');
      }
    }

    setLoading(false);
  };

  // Forgot password handler
  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError('');
    setForgotLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(forgotEmail, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) {
      setForgotError(error.message);
    } else {
      setForgotSent(true);
    }
    setForgotLoading(false);
  };

  const [emailVerificationSent, setEmailVerificationSent] = useState(false);
  const prevLoading = useRef(false);
  useEffect(() => {
    if (prevLoading.current && !loading && tab === 'signup' && signupMethod === 'email' && !error) {
      setEmailVerificationSent(true);
    }
    prevLoading.current = loading;
  }, [loading, tab, signupMethod, error]);

  const switchTab = (t: AuthTab) => {
    setTab(t);
    setError('');
    setSuccess('');
    setEmailVerificationSent(false);
    setOtpSent(false);
    setOtp(['', '', '', '', '', '']);
    setShowForgotPassword(false);
    setForgotSent(false);
    setForgotError('');
    setForgotEmail('');
  };

  // ── Forgot Password Screen ────────────────────────────────────────────────────
  if (showForgotPassword) {
    return (
      <div className="min-h-screen bg-[#0b0e1a] flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="bg-[#111827] border border-[#1e2538] rounded-2xl p-8">
            <button
              onClick={() => { setShowForgotPassword(false); setForgotSent(false); setForgotError(''); setForgotEmail(''); }}
              className="flex items-center gap-2 text-gray-500 hover:text-gray-300 text-sm mb-6 transition-colors"
            >
              <ArrowLeft size={15} /> Back to Sign In
            </button>

            {forgotSent ? (
              <div className="text-center">
                <div className="w-14 h-14 bg-emerald-500/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Mail size={28} className="text-emerald-400" />
                </div>
                <h2 className="text-white text-xl font-bold mb-2">Check your email</h2>
                <p className="text-gray-400 text-sm mb-2">We've sent a password reset link to</p>
                <p className="text-emerald-400 font-semibold text-sm mb-5 break-all">{forgotEmail}</p>
                <p className="text-gray-500 text-xs mb-6">
                  Click the link in the email to reset your password. The link expires in 1 hour.
                </p>
                <div className="bg-[#0b0e1a] border border-[#1e2538] rounded-xl p-4 text-left">
                  <p className="text-gray-500 text-xs">Didn't receive it? Check your spam folder, or</p>
                  <button
                    onClick={() => { setForgotSent(false); }}
                    className="text-emerald-400 text-xs hover:underline mt-1"
                  >
                    Try again with a different email
                  </button>
                </div>
              </div>
            ) : (
              <>
                <h2 className="text-2xl font-bold text-white mb-1">Forgot password?</h2>
                <p className="text-gray-500 text-sm mb-6">
                  Enter your email and we'll send you a reset link.
                </p>
                <form onSubmit={handleForgotPassword} className="space-y-4">
                  <div>
                    <label className="block text-sm text-gray-400 mb-1.5">Email address</label>
                    <input
                      type="email"
                      value={forgotEmail}
                      onChange={e => setForgotEmail(e.target.value)}
                      placeholder="you@example.com"
                      required
                      className="w-full bg-[#0b0e1a] border border-[#1e2538] rounded-xl px-4 py-3 text-white placeholder-gray-600 text-sm focus:outline-none focus:border-emerald-500 transition-colors"
                    />
                  </div>
                  {forgotError && (
                    <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-red-400 text-sm">
                      {forgotError}
                    </div>
                  )}
                  <button
                    type="submit"
                    disabled={forgotLoading || !forgotEmail}
                    className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-xl text-sm transition-all"
                  >
                    {forgotLoading ? 'Sending...' : 'Send Reset Link'}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ── Email Verification Screen ─────────────────────────────────────────────────
  if (emailVerificationSent) {
    return (
      <div className="min-h-screen bg-[#0b0e1a] flex items-center justify-center p-6">
        <div className="bg-[#111827] border border-[#1e2538] rounded-2xl p-10 w-full max-w-md text-center">
          <div className="w-16 h-16 bg-emerald-500/10 rounded-2xl flex items-center justify-center mx-auto mb-5">
            <Mail size={32} className="text-emerald-400" />
          </div>
          <h2 className="text-white text-2xl font-bold mb-2">Check your email</h2>
          <p className="text-gray-400 text-sm mb-2">
            We've sent a verification link to
          </p>
          <p className="text-emerald-400 font-semibold text-sm mb-6 break-all">{email}</p>
          <p className="text-gray-500 text-xs mb-6">
            Click the link in the email to verify your account. After verifying, come back here and sign in.
          </p>
          <div className="bg-[#0b0e1a] border border-[#1e2538] rounded-xl p-4 mb-6 text-left">
            <p className="text-gray-500 text-xs">Didn't receive it? Check your spam folder, or</p>
            <button
              onClick={() => supabase.auth.resend({ type: 'signup', email })}
              className="text-emerald-400 text-xs hover:underline mt-1"
            >
              Resend verification email
            </button>
          </div>
          <button
            onClick={() => { setEmailVerificationSent(false); switchTab('login'); }}
            className="w-full bg-emerald-500 hover:bg-emerald-400 text-white font-semibold py-3 rounded-xl text-sm transition-colors"
          >
            Go to Sign In
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b0e1a] flex">
      {/* Left panel */}
      <div className="hidden lg:flex flex-col justify-between w-1/2 bg-gradient-to-br from-[#0f1629] to-[#0b0e1a] p-12 border-r border-[#1e2538]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center">
            <TrendingUp size={22} className="text-white" />
          </div>
          <span className="text-white text-xl font-bold tracking-tight">Financial Lifeguard Trader</span>
        </div>
        <div className="space-y-8">
          <div>
            <h1 className="text-5xl font-bold text-white leading-tight mb-4">
              Trade Smart.<br />
              <span className="text-emerald-400">Learn Fast.</span>
            </h1>
            <p className="text-gray-400 text-lg leading-relaxed">
              Practice trading with $10,000 in virtual funds. Real market data, zero risk.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4">
            {[
              { icon: BarChart2, title: 'Real-Time Charts', desc: 'TradingView-style candlestick charts with live data' },
              { icon: Shield, title: 'Zero Risk', desc: 'Trade with virtual money. Learn without losing real funds.' },
              { icon: Zap, title: 'Instant Execution', desc: 'Market orders, limit orders, stop loss & take profit' },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex gap-4 p-4 bg-[#151929] rounded-xl border border-[#1e2538]">
                <div className="w-10 h-10 bg-emerald-500/10 rounded-lg flex items-center justify-center shrink-0">
                  <Icon size={20} className="text-emerald-400" />
                </div>
                <div>
                  <p className="text-white font-semibold text-sm">{title}</p>
                  <p className="text-gray-500 text-xs mt-0.5">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-6 text-sm text-gray-500">
          <span>Stocks · Forex · Crypto</span><span>·</span>
          <span>Paper Trading</span><span>·</span><span>Free Forever</span>
        </div>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex items-center justify-center p-6 overflow-y-auto">
        <div className="w-full max-w-md py-8">
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="w-9 h-9 bg-emerald-500 rounded-xl flex items-center justify-center">
              <TrendingUp size={18} className="text-white" />
            </div>
            <span className="text-white text-xl font-bold">Financial Lifeguard Trader</span>
          </div>

          <div className="bg-[#111827] border border-[#1e2538] rounded-2xl p-8">
            <div className="mb-5">
              <h2 className="text-2xl font-bold text-white mb-1">
                {tab === 'login' ? 'Welcome back' : 'Create account'}
              </h2>
              <p className="text-gray-500 text-sm">
                {tab === 'login' ? 'Sign in to your trading account' : 'Start with $10,000 virtual funds'}
              </p>
            </div>

            {/* Tab switcher */}
            <div className="flex bg-[#0b0e1a] rounded-xl p-1 mb-5">
              {(['login', 'signup'] as AuthTab[]).map(t => (
                <button
                  key={t}
                  type="button"
                  onClick={() => switchTab(t)}
                  className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${tab === t ? 'bg-emerald-500 text-white' : 'text-gray-500 hover:text-gray-300'}`}
                >
                  {t === 'login' ? 'Sign In' : 'Sign Up'}
                </button>
              ))}
            </div>

            {/* ── MOBILE LOGIN UNAVAILABLE BANNER ── */}
            {tab === 'signup' && (
              <div className="mb-5 bg-amber-500/10 border border-amber-500/25 rounded-xl px-4 py-3 flex items-start gap-3">
                <Phone size={16} className="text-amber-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-amber-400 text-xs font-semibold mb-0.5">Mobile Login — Coming Soon</p>
                  <p className="text-amber-300/70 text-xs leading-relaxed">
                    Phone / OTP sign-up is not available yet. Please use <span className="text-amber-300 font-medium">Gmail</span> or <span className="text-amber-300 font-medium">Email</span> to create your account.
                  </p>
                </div>
              </div>
            )}

            {tab === 'login' && (
              <div className="mb-5 bg-amber-500/10 border border-amber-500/25 rounded-xl px-4 py-3 flex items-start gap-3">
                <Phone size={16} className="text-amber-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-amber-400 text-xs font-semibold mb-0.5">Mobile Login — Coming Soon</p>
                  <p className="text-amber-300/70 text-xs leading-relaxed">
                    Phone number login is not available yet. Please sign in with <span className="text-amber-300 font-medium">Gmail</span> or your <span className="text-amber-300 font-medium">Email & Password</span>.
                  </p>
                </div>
              </div>
            )}

            {/* Signup method toggle */}
            {tab === 'signup' && (
              <div className="flex bg-[#0b0e1a] border border-[#1e2538] rounded-xl p-1 mb-5">
                <button
                  type="button"
                  onClick={() => { setSignupMethod('email'); setOtpSent(false); setError(''); }}
                  className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-medium transition-all ${signupMethod === 'email' ? 'bg-[#1e2538] text-white' : 'text-gray-600 hover:text-gray-400'}`}
                >
                  <Mail size={13} /> Email
                </button>
                <button
                  type="button"
                  onClick={() => { setSignupMethod('phone'); setError(''); }}
                  className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-medium transition-all ${signupMethod === 'phone' ? 'bg-[#1e2538] text-white' : 'text-gray-600 hover:text-gray-400'}`}
                >
                  <Phone size={13} /> Phone / OTP
                  <span className="text-[10px] bg-amber-500/20 text-amber-400 px-1.5 py-0.5 rounded-full font-normal">Soon</span>
                </button>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">

              {/* ── USERNAME (signup only) ── */}
              {tab === 'signup' && (
                <div>
                  <label className="block text-sm text-gray-400 mb-1.5">Username</label>
                  <div className="relative">
                    <input
                      type="text"
                      value={username}
                      onChange={e => setUsername(e.target.value.replace(/\s/g, ''))}
                      placeholder="CryptoWolf_99"
                      maxLength={20}
                      className={`w-full bg-[#0b0e1a] border rounded-xl px-4 py-3 pr-10 text-white placeholder-gray-600 text-sm focus:outline-none transition-colors ${
                        usernameStatus === 'available' ? 'border-emerald-500' :
                        usernameStatus === 'taken' ? 'border-red-500' :
                        'border-[#1e2538] focus:border-emerald-500'
                      }`}
                    />
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                      {usernameStatus === 'checking' && <RefreshCw size={14} className="text-gray-500 animate-spin" />}
                      {usernameStatus === 'available' && <Check size={14} className="text-emerald-400" />}
                      {usernameStatus === 'taken' && <AlertCircle size={14} className="text-red-400" />}
                    </div>
                  </div>
                  {usernameStatus === 'available' && (
                    <p className="text-emerald-400 text-xs mt-1">✓ Username is available</p>
                  )}
                  {usernameStatus === 'taken' && (
                    <div className="mt-2">
                      <p className="text-red-400 text-xs mb-1.5">Username taken. Try one of these:</p>
                      <div className="flex flex-wrap gap-1.5">
                        {usernameSuggestions.map(s => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => { setUsername(s); setUsernameStatus('idle'); }}
                            className="text-xs bg-[#1e2538] hover:bg-emerald-500/10 hover:text-emerald-400 border border-[#2a3148] hover:border-emerald-500/30 text-gray-400 px-2.5 py-1 rounded-lg transition-colors"
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ── EMAIL + PASSWORD (login + email signup) ── */}
              {(tab === 'login' || signupMethod === 'email') && (
                <>
                  <div>
                    <label className="block text-sm text-gray-400 mb-1.5">Email address</label>
                    <input
                      type="email"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full bg-[#0b0e1a] border border-[#1e2538] rounded-xl px-4 py-3 text-white placeholder-gray-600 text-sm focus:outline-none focus:border-emerald-500 transition-colors"
                      required
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-sm text-gray-400">Password</label>
                      {tab === 'login' && (
                        <button
                          type="button"
                          onClick={() => { setShowForgotPassword(true); setForgotEmail(email); }}
                          className="text-xs text-emerald-400 hover:text-emerald-300 hover:underline transition-colors"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full bg-[#0b0e1a] border border-[#1e2538] rounded-xl px-4 py-3 pr-12 text-white placeholder-gray-600 text-sm focus:outline-none focus:border-emerald-500 transition-colors"
                        required
                        minLength={6}
                      />
                      <button type="button" onClick={() => setShowPassword(p => !p)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300">
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>
                </>
              )}

              {/* ── PHONE + ISD (phone signup) — UI shown but disabled ── */}
              {tab === 'signup' && signupMethod === 'phone' && !otpSent && (
                <div className="opacity-50 pointer-events-none select-none">
                  <label className="block text-sm text-gray-400 mb-1.5">Phone number</label>
                  <div className="flex gap-2">
                    {/* Country code dropdown */}
                    <div className="relative">
                      <button
                        type="button"
                        disabled
                        className="flex items-center gap-1.5 bg-[#0b0e1a] border border-[#1e2538] rounded-xl px-3 py-3 text-white text-sm whitespace-nowrap cursor-not-allowed"
                      >
                        <span>{selectedCountry.flag}</span>
                        <span className="text-gray-400">{selectedCountry.code}</span>
                        <ChevronDown size={13} className="text-gray-600" />
                      </button>
                    </div>
                    <input
                      type="tel"
                      disabled
                      placeholder="9876543210"
                      className="flex-1 bg-[#0b0e1a] border border-[#1e2538] rounded-xl px-4 py-3 text-white placeholder-gray-600 text-sm cursor-not-allowed"
                    />
                  </div>
                  <p className="text-amber-400/70 text-xs mt-2 flex items-center gap-1.5">
                    <AlertCircle size={11} />
                    Phone sign-up coming soon — please use Email or Gmail above.
                  </p>
                </div>
              )}

              {/* ── OTP INPUT (also disabled) ── */}
              {tab === 'signup' && signupMethod === 'phone' && otpSent && (
                <div>
                  <label className="block text-sm text-gray-400 mb-1.5">
                    Enter OTP sent to {selectedCountry.code} {phone}
                  </label>
                  <div className="flex gap-2 justify-between mb-3">
                    {otp.map((digit, idx) => (
                      <input
                        key={idx}
                        ref={el => { otpRefs.current[idx] = el; }}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={e => handleOtpChange(idx, e.target.value)}
                        onKeyDown={e => handleOtpKeyDown(idx, e)}
                        className="w-12 h-12 text-center bg-[#0b0e1a] border border-[#1e2538] rounded-xl text-white text-lg font-bold focus:outline-none focus:border-emerald-500 transition-colors"
                      />
                    ))}
                  </div>
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      disabled={otpTimer > 0}
                      onClick={sendOtp}
                      className="text-xs text-emerald-400 hover:underline disabled:text-gray-600 disabled:no-underline"
                    >
                      {otpTimer > 0 ? `Resend in ${otpTimer}s` : 'Resend OTP'}
                    </button>
                    <button
                      type="button"
                      onClick={() => { setOtpSent(false); setOtp(['', '', '', '', '', '']); }}
                      className="text-xs text-gray-600 hover:text-gray-400"
                    >
                      Change number
                    </button>
                  </div>
                </div>
              )}

              {/* Error */}
              {error && !error.startsWith('USERNAME_TAKEN') && (
                <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-red-400 text-sm">
                  {error}
                </div>
              )}

              {/* Success */}
              {success && (
                <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-4 py-3 text-emerald-400 text-sm">
                  {success}
                </div>
              )}

              {/* Submit — disable if phone signup selected */}
              {tab === 'signup' && signupMethod === 'phone' && !otpSent ? (
                <button
                  type="button"
                  disabled
                  className="w-full bg-gray-700 cursor-not-allowed text-gray-500 font-semibold py-3 rounded-xl text-sm"
                >
                  Phone Sign-Up Coming Soon
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={loading || (tab === 'signup' && usernameStatus === 'taken')}
                  className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-xl transition-all text-sm"
                >
                  {loading
                    ? 'Please wait...'
                    : tab === 'login'
                    ? 'Sign In'
                    : otpSent
                    ? 'Verify OTP & Create Account'
                    : 'Create Account'}
                </button>
              )}
            </form>

            {/* Divider */}
            <div className="relative my-5">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[#1e2538]" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-[#111827] px-2 text-gray-500">Or continue with</span>
              </div>
            </div>

            {/* Google */}
            <button
              type="button"
              onClick={handleGoogleLogin}
              className="w-full bg-white hover:bg-gray-100 text-black font-semibold py-3 rounded-xl flex items-center justify-center gap-3 transition-colors text-sm"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.66l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
              </svg>
              Continue with Google
            </button>

            {tab === 'signup' && (
              <p className="text-center text-gray-600 text-xs mt-4">
                You'll receive $10,000 in virtual funds instantly upon signup.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}