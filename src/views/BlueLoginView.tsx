import React, { useState, useRef } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { QuickLoginAccount } from '../types.ts';
import {
  KeyRound,
  UserCheck,
  AlertCircle,
  CheckCircle2,
  Lock,
  User,
  Mail,
  Eye,
  EyeOff,
  ShieldCheck,
  Zap,
  X,
} from 'lucide-react';

interface BlueLoginViewProps {
  onLoginSuccess?: () => void;
}

export const BlueLoginView: React.FC<BlueLoginViewProps> = ({ onLoginSuccess }) => {
  const { login, register, quickAccounts, quickLogin, removeQuickAccount } = useAuth();

  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login');

  // Login form state
  const [loginIdentifier, setLoginIdentifier] = useState<string>('');
  const [loginPassword, setLoginPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const loginPasswordInputRef = useRef<HTMLInputElement | null>(null);

  // Register form state
  const [regUsername, setRegUsername] = useState<string>('');
  const [regContact, setRegContact] = useState<string>(''); // optional email or phone
  const [regPassword, setRegPassword] = useState<string>('');
  const [regConfirmPassword, setRegConfirmPassword] = useState<string>('');
  const [showRegPassword, setShowRegPassword] = useState<boolean>(false);
  const [autoSignInOnCreate, setAutoSignInOnCreate] = useState<boolean>(true);

  // Status & feedback
  const [loading, setLoading] = useState<boolean>(false);
  const [quickLoadingId, setQuickLoadingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [successMsg, setSuccessMsg] = useState<string>('');

  const switchToTab = (tab: 'login' | 'register') => {
    setErrorMsg('');
    setSuccessMsg('');
    if (tab === 'login' && regUsername.trim() && !loginIdentifier.trim()) {
      setLoginIdentifier(regUsername.trim());
    } else if (tab === 'register' && loginIdentifier.trim() && !regUsername.trim()) {
      setRegUsername(loginIdentifier.trim());
    }
    setActiveTab(tab);
  };

  const handleQuickAccountSignIn = async (account: QuickLoginAccount) => {
    setErrorMsg('');
    setSuccessMsg('');

    if (!account.hasQuickCookie) {
      setLoginIdentifier(account.username);
      setSuccessMsg(`Selected ${account.username}. Enter or autofill your password below to log in.`);
      setTimeout(() => loginPasswordInputRef.current?.focus(), 50);
      return;
    }

    setQuickLoadingId(account.id);
    try {
      const res = await quickLogin(account);
      if (res.success) {
        setSuccessMsg(`Quick Login verified! Welcome back, ${account.username}.`);
        onLoginSuccess?.();
      } else {
        setLoginIdentifier(account.username);
        setErrorMsg(res.message || 'Username and password do not line up. Please log in with your password.');
        if (res.requiresPassword) {
          setTimeout(() => loginPasswordInputRef.current?.focus(), 50);
        }
      }
    } catch {
      setErrorMsg('Connection error. Please try again.');
    } finally {
      setQuickLoadingId(null);
    }
  };

  const handleVerifiedQuickLogin = async () => {
    setErrorMsg('');
    setSuccessMsg('');

    const username = loginIdentifier.trim();
    const password = loginPassword.trim();
    if (!username || !password) {
      setErrorMsg('Enter both your username and password so they line up for Quick Login.');
      return;
    }

    setLoading(true);
    try {
      const res = await quickLogin({ username, password });
      if (res.success) {
        setSuccessMsg(`Credentials verified! Quick Login unlocked for ${username}.`);
        onLoginSuccess?.();
      } else {
        setErrorMsg(res.message || 'Username and password do not line up.');
      }
    } catch {
      setErrorMsg('Connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const identifier = loginIdentifier.trim();
    const password = loginPassword.trim();
    if (!identifier) {
      setErrorMsg('Please enter your username.');
      return;
    }
    if (!password) {
      setErrorMsg('Please enter your password to log in.');
      return;
    }

    setLoading(true);
    try {
      const res = await login(identifier, password);
      if (res.success) {
        setSuccessMsg('Login verified & account saved! Entering Blue Lock...');
        onLoginSuccess?.();
      } else {
        setErrorMsg(res.message || 'Account not found. You must create an account first before logging in.');
      }
    } catch {
      setErrorMsg('Connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const username = regUsername.trim();
    const contact = regContact.trim();
    const password = regPassword.trim();
    const confirmPassword = regConfirmPassword.trim();

    if (!username) {
      setErrorMsg('Please choose a username.');
      return;
    }
    if (!password) {
      setErrorMsg('Please create a password for your account.');
      return;
    }
    if (password.length < 4) {
      setErrorMsg('Password must be at least 4 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match. Please re-enter.');
      return;
    }

    setLoading(true);

    const isEmail = Boolean(contact && contact.includes('@'));
    const isPhone = Boolean(contact && !isEmail);

    try {
      const res = await register({
        username,
        email: isEmail ? contact : undefined,
        phone: isPhone ? contact : undefined,
        password,
        auto_login: autoSignInOnCreate,
      });

      if (res.success) {
        if (autoSignInOnCreate) {
          setSuccessMsg(`Account created & saved for ${username}! Logging in...`);
          onLoginSuccess?.();
        } else {
          setLoginIdentifier(username);
          setLoginPassword(password);
          setRegPassword('');
          setRegConfirmPassword('');
          setActiveTab('login');
          setSuccessMsg(`Account & password saved for ${username}! Click Log In or Quick Login below to enter.`);
        }
      } else {
        setErrorMsg(res.message || 'Registration failed. This account may already exist.');
      }
    } catch {
      setErrorMsg('Failed to create account. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const matchingQuickAccount = quickAccounts.find(
    (acc) => acc.username.toLowerCase() === loginIdentifier.trim().toLowerCase()
  );

  return (
    <div className="relative min-h-[90vh] flex items-center justify-center py-10 px-4 sm:px-6">
      {/* Background Ambience */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-cyan-500/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-10 right-1/4 w-[350px] h-[350px] bg-blue-600/10 rounded-full blur-[100px] pointer-events-none" />

      {/* Main Login / Register Card */}
      <div className="relative w-full max-w-md rounded-3xl bg-slate-950/95 border border-cyan-500/50 shadow-2xl p-6 sm:p-8 backdrop-blur-2xl glow-cyan overflow-hidden">
        {/* Brand Header */}
        <div className="text-center mb-6">
          <div className="flex items-center justify-center gap-3 mb-2">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center text-slate-950 font-black font-heading text-xl shadow-lg glow-cyan-sm">
              BL
            </div>
            <h1 className="text-3xl font-black font-heading text-slate-100 tracking-wider">
              BLUE LOCK
            </h1>
          </div>
          <p className="text-xs text-slate-400 font-mono">
            Sign in to access tactical scout data, ego duels, and lineup tools
          </p>
        </div>

        {/* Status Alerts */}
        {errorMsg && (
          <div className="mb-4 p-3.5 rounded-xl bg-rose-950/80 border border-rose-500/60 text-rose-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 animate-fade-in">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{errorMsg}</span>
            </div>
            {errorMsg.toLowerCase().includes('create an account') && (
              <button
                type="button"
                onClick={() => {
                  setRegUsername(loginIdentifier.trim());
                  setActiveTab('register');
                  setErrorMsg('');
                }}
                className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 font-bold font-heading uppercase text-[10px] shrink-0 transition-colors cursor-pointer"
              >
                Sign Up Now →
              </button>
            )}
          </div>
        )}

        {successMsg && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-950/70 border border-emerald-500/50 text-emerald-300 text-xs flex items-center gap-2 animate-fade-in">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Slide Bar: Login and Create Account */}
        <div className="flex items-center gap-1 p-1 rounded-2xl bg-slate-900 border border-slate-800 mb-6">
          <button
            type="button"
            onClick={() => switchToTab('login')}
            className={`flex-1 py-2 rounded-xl text-xs font-heading font-bold uppercase tracking-wider transition-all cursor-pointer ${
              activeTab === 'login'
                ? 'bg-cyan-500 text-slate-950 glow-cyan-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => switchToTab('register')}
            className={`flex-1 py-2 rounded-xl text-xs font-heading font-bold uppercase tracking-wider transition-all cursor-pointer ${
              activeTab === 'register'
                ? 'bg-cyan-500 text-slate-950 glow-cyan-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Create Account
          </button>
        </div>

        {/* TAB 1: LOGIN */}
        {activeTab === 'login' && (
          <div className="space-y-5">
            {/* Saved Accounts / Quicker Login Section */}
            <div className="rounded-2xl bg-slate-900/75 border border-cyan-500/25 p-3.5">
              <div className="flex items-center justify-between mb-2.5">
                <div className="flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-cyan-400" />
                  <span className="text-[11px] font-heading font-bold uppercase tracking-wider text-cyan-300">
                    Saved Accounts • Quicker Login
                  </span>
                </div>
                <span className="text-[10px] font-mono text-slate-400">
                  {quickAccounts.length > 0 ? `${quickAccounts.length} Saved` : 'Create Account First'}
                </span>
              </div>

              {quickAccounts.length > 0 ? (
                <div className="space-y-2 max-h-44 overflow-y-auto pr-0.5">
                  {quickAccounts.map((acc) => (
                    <div
                      key={acc.id}
                      className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-950/90 border border-slate-800 hover:border-cyan-500/40 transition-all"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-700 flex items-center justify-center font-heading font-black text-xs text-white border border-cyan-400/50 shrink-0">
                          {acc.username.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-100 truncate">
                            {acc.username}
                          </div>
                          <div
                            className={`text-[10px] font-mono truncate ${
                              acc.hasQuickCookie ? 'text-emerald-400' : 'text-amber-400'
                            }`}
                          >
                            {acc.hasQuickCookie ? 'Saved & Verified • 1-Tap Login' : 'Saved Account • Click to Fill'}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleQuickAccountSignIn(acc)}
                          disabled={loading || quickLoadingId !== null}
                          className="px-2.5 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500 text-cyan-300 hover:text-slate-950 border border-cyan-500/40 text-[11px] font-heading font-bold uppercase tracking-wider flex items-center gap-1 transition-all cursor-pointer disabled:opacity-50"
                        >
                          {quickLoadingId === acc.id ? (
                            <div className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <Zap className="w-3 h-3" />
                          )}
                          <span>{acc.hasQuickCookie ? 'Quick Login' : 'Select'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => removeQuickAccount(acc.id)}
                          title="Remove from Saved Accounts"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-900 transition-colors cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[11px] text-slate-400 font-mono leading-relaxed">
                  Create an account or log in to save your account here for 1-tap Quicker Login on future visits.
                </p>
              )}
            </div>

            <form method="post" autoComplete="on" onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label
                    htmlFor="login-username"
                    className="text-xs font-semibold text-slate-300 uppercase tracking-wider font-heading"
                  >
                    Username
                  </label>
                  {matchingQuickAccount?.hasQuickCookie && (
                    <button
                      type="button"
                      onClick={() => handleQuickAccountSignIn(matchingQuickAccount)}
                      className="text-[10px] font-mono text-cyan-400 hover:text-cyan-300 flex items-center gap-1 cursor-pointer"
                    >
                      <Zap className="w-3 h-3" /> Saved — Use Quick Login
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    id="login-username"
                    name="username"
                    type="text"
                    autoComplete="username"
                    value={loginIdentifier}
                    onChange={(e) => setLoginIdentifier(e.target.value)}
                    placeholder="Enter your username..."
                    className="w-full bg-slate-900/90 border border-slate-700/80 rounded-xl pl-10 pr-4 py-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 font-mono transition-all"
                    required
                  />
                  <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label
                    htmlFor="login-password"
                    className="text-xs font-semibold text-slate-300 uppercase tracking-wider font-heading"
                  >
                    Password
                  </label>
                  <span className="text-[11px] text-cyan-400 font-mono">
                    Required
                  </span>
                </div>
                <div className="relative">
                  <input
                    ref={loginPasswordInputRef}
                    id="login-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your password..."
                    className="w-full bg-slate-900/90 border border-slate-700/80 rounded-xl pl-10 pr-10 py-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 font-mono transition-all"
                    required
                  />
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition-colors"
                    title={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                <button
                  type="submit"
                  disabled={loading || quickLoadingId !== null}
                  className="flex-1 py-3.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-black font-heading text-sm uppercase tracking-wider transition-all glow-cyan cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                      <span>Logging in...</span>
                    </>
                  ) : (
                    <>
                      <KeyRound className="w-4 h-4" />
                      <span>Log In</span>
                    </>
                  )}
                </button>

                {loginIdentifier.trim() && loginPassword.trim() && !matchingQuickAccount?.hasQuickCookie && (
                  <button
                    type="button"
                    onClick={handleVerifiedQuickLogin}
                    disabled={loading || quickLoadingId !== null}
                    title="Verify credentials line up and unlock Quick Login"
                    className="px-4 py-3.5 rounded-xl bg-slate-900 hover:bg-cyan-950/60 border border-cyan-500/40 text-cyan-300 font-bold font-heading text-xs uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <Zap className="w-4 h-4 text-cyan-400" />
                    <span>Quick Login</span>
                  </button>
                )}
              </div>

              <div className="text-center pt-1">
                <p className="text-xs text-slate-400">
                  Don't have an account?{' '}
                  <button
                    type="button"
                    onClick={() => switchToTab('register')}
                    className="text-cyan-400 hover:underline font-bold font-heading uppercase tracking-wide cursor-pointer"
                  >
                    Create an account
                  </button>
                </p>
              </div>
            </form>
          </div>
        )}

        {/* TAB 2: CREATE ACCOUNT */}
        {activeTab === 'register' && (
          <form method="post" autoComplete="on" onSubmit={handleRegisterSubmit} className="space-y-3.5">
            <div>
              <label
                htmlFor="reg-username"
                className="block text-xs font-semibold text-slate-300 uppercase tracking-wider font-heading mb-1.5"
              >
                Create a Username
              </label>
              <div className="relative">
                <input
                  id="reg-username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  value={regUsername}
                  onChange={(e) => setRegUsername(e.target.value)}
                  placeholder="Choose a username..."
                  className="w-full bg-slate-900/90 border border-slate-700/80 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 font-mono transition-all"
                  required
                />
                <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            <div>
              <label
                htmlFor="reg-password"
                className="block text-xs font-semibold text-slate-300 uppercase tracking-wider font-heading mb-1.5"
              >
                Create a Password
              </label>
              <div className="relative">
                <input
                  id="reg-password"
                  name="password"
                  type={showRegPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="Create your password (min 4 chars)..."
                  className="w-full bg-slate-900/90 border border-slate-700/80 rounded-xl pl-10 pr-10 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 font-mono transition-all"
                  required
                />
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <button
                  type="button"
                  onClick={() => setShowRegPassword(!showRegPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition-colors"
                  title={showRegPassword ? 'Hide password' : 'Show password'}
                >
                  {showRegPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label
                  htmlFor="reg-confirm-password"
                  className="text-xs font-semibold text-slate-300 uppercase tracking-wider font-heading"
                >
                  Confirm Password
                </label>
                {regConfirmPassword && (
                  <span
                    className={`text-[10px] font-mono ${
                      regPassword === regConfirmPassword ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {regPassword === regConfirmPassword ? 'Passwords match' : 'Passwords do not match'}
                  </span>
                )}
              </div>
              <div className="relative">
                <input
                  id="reg-confirm-password"
                  name="confirm-password"
                  type={showRegPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={regConfirmPassword}
                  onChange={(e) => setRegConfirmPassword(e.target.value)}
                  placeholder="Confirm your password..."
                  className="w-full bg-slate-900/90 border border-slate-700/80 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 font-mono transition-all"
                  required
                />
                <ShieldCheck className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label
                  htmlFor="reg-contact"
                  className="text-xs font-semibold text-slate-300 uppercase tracking-wider font-heading"
                >
                  Email or Phone Number
                </label>
                <span className="text-[11px] text-slate-400 font-mono">
                  Optional
                </span>
              </div>
              <div className="relative">
                <input
                  id="reg-contact"
                  name="email"
                  type="text"
                  autoComplete="email"
                  value={regContact}
                  onChange={(e) => setRegContact(e.target.value)}
                  placeholder="Optional: user@example.com or phone"
                  className="w-full bg-slate-900/90 border border-slate-700/80 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 font-mono transition-all"
                />
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-cyan-950/30 border border-cyan-500/20 text-[11px] font-mono text-cyan-300/90 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoSignInOnCreate}
                onChange={(e) => setAutoSignInOnCreate(e.target.checked)}
                className="w-4 h-4 rounded accent-cyan-400 cursor-pointer shrink-0"
              />
              <span>Save account & log in immediately (also unlocks Quicker Login)</span>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-black font-heading text-sm uppercase tracking-wider transition-all glow-cyan cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                  <span>Creating & Saving...</span>
                </>
              ) : (
                <>
                  <UserCheck className="w-4 h-4" />
                  <span>{autoSignInOnCreate ? 'Create Account & Log In' : 'Create & Save Account'}</span>
                </>
              )}
            </button>

            <div className="text-center pt-2">
              <p className="text-xs text-slate-400">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => switchToTab('login')}
                  className="text-cyan-400 hover:underline font-bold font-heading uppercase tracking-wide cursor-pointer"
                >
                  Log in
                </button>
              </p>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
