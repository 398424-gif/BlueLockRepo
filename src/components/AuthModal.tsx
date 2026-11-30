import React, { useState, useRef } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { QuickLoginAccount } from '../types.ts';
import { X, KeyRound, Sparkles, AlertCircle, Zap, Lock, Eye, EyeOff } from 'lucide-react';

export const AuthModal: React.FC = () => {
  const {
    isAuthModalOpen,
    closeAuthModal,
    login,
    register,
    quickAccounts,
    quickLogin,
    removeQuickAccount,
    authPromptMessage,
  } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [loginIdentifier, setLoginIdentifier] = useState<string>('');
  const [username, setUsername] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const passwordInputRef = useRef<HTMLInputElement | null>(null);

  if (!isAuthModalOpen) return null;

  const switchMode = (nextMode: 'login' | 'register') => {
    setError('');
    if (nextMode === 'login' && username.trim() && !loginIdentifier.trim()) {
      setLoginIdentifier(username.trim());
    } else if (nextMode === 'register' && loginIdentifier.trim() && !username.trim()) {
      setUsername(loginIdentifier.trim());
    }
    setMode(nextMode);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (mode === 'login') {
        const identifier = loginIdentifier.trim();
        if (!identifier) {
          setError('Please provide your username or email.');
          setSubmitting(false);
          return;
        }
        if (!password.trim()) {
          setError('Please enter your password.');
          setSubmitting(false);
          return;
        }
        const res = await login(identifier, password.trim());
        if (!res.success) {
          setError(res.message || 'Username and password do not line up.');
        }
      } else {
        if (!username.trim()) {
          setError('Username is required.');
          setSubmitting(false);
          return;
        }
        if (!password.trim() || password.trim().length < 4) {
          setError('Please create a password (at least 4 characters).');
          setSubmitting(false);
          return;
        }
        if (password.trim() !== confirmPassword.trim()) {
          setError('Passwords do not match.');
          setSubmitting(false);
          return;
        }
        const res = await register({
          username: username.trim(),
          email: email.trim() || undefined,
          password: password.trim(),
          auto_login: true,
        });
        if (!res.success) {
          setError(res.message || 'Registration failed. Username may already be taken.');
        }
      }
    } catch {
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSavedQuickLogin = async (account: QuickLoginAccount) => {
    setError('');
    if (!account.hasQuickCookie) {
      setLoginIdentifier(account.username);
      setTimeout(() => passwordInputRef.current?.focus(), 50);
      return;
    }
    setSubmitting(true);
    const res = await quickLogin(account);
    if (!res.success) {
      setLoginIdentifier(account.username);
      setError(res.message || 'Username and password do not line up.');
      if (res.requiresPassword) {
        setTimeout(() => passwordInputRef.current?.focus(), 50);
      }
    }
    setSubmitting(false);
  };

  const handleQuickDemoLogin = async () => {
    setError('');
    setSubmitting(true);
    await login('egoist@bluelock.jp');
    setSubmitting(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-md bg-slate-900 border border-cyan-500/50 rounded-2xl p-6 shadow-2xl glow-cyan max-h-[90vh] overflow-y-auto">
        <button
          onClick={closeAuthModal}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-100 p-1.5 rounded-lg hover:bg-slate-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center mb-5">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-cyan-500/10 border border-cyan-400/30 text-cyan-400 mb-3 glow-cyan-sm">
            <KeyRound className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-bold font-heading text-slate-100 tracking-wider">
            {mode === 'login' ? 'EGOIST VERIFICATION' : 'ENROLL IN BLUE LOCK'}
          </h2>
          <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
            {authPromptMessage || 'Authenticate to persist tactical notes, custom lineups, and tier lists.'}
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-950/70 border border-rose-500/50 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {mode === 'login' && quickAccounts.length > 0 && (
          <div className="mb-4 p-3 rounded-xl bg-slate-950/80 border border-cyan-500/30 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-heading font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-cyan-400" /> Quicker Login
              </span>
              <span className="text-[10px] font-mono text-emerald-400">Saved Accounts</span>
            </div>
            {quickAccounts.map((acc) => (
              <div
                key={acc.id}
                className="flex items-center justify-between gap-2 p-2 rounded-lg bg-slate-900 border border-slate-800"
              >
                <span className="text-xs font-bold text-slate-100 truncate">{acc.username}</span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleSavedQuickLogin(acc)}
                    disabled={submitting}
                    className="px-2.5 py-1 rounded-md bg-cyan-500/20 hover:bg-cyan-500 text-cyan-300 hover:text-slate-950 text-[11px] font-heading font-bold uppercase transition-colors cursor-pointer"
                  >
                    {acc.hasQuickCookie ? 'Quick Login' : 'Select'}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeQuickAccount(acc.id)}
                    className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
                    title="Remove saved account"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <form method="post" autoComplete="on" onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'login' ? (
            <div>
              <label
                htmlFor="modal-login-username"
                className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1 font-heading"
              >
                Username or Email
              </label>
              <input
                id="modal-login-username"
                name="username"
                type="text"
                autoComplete="username"
                value={loginIdentifier}
                onChange={(e) => setLoginIdentifier(e.target.value)}
                placeholder="Enter your username..."
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400"
              />
            </div>
          ) : (
            <div>
              <label
                htmlFor="modal-reg-username"
                className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1 font-heading"
              >
                Egoist Handle / Username
              </label>
              <input
                id="modal-reg-username"
                name="username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. Kaiser_Striker_10"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="modal-password"
              className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1 font-heading"
            >
              Password
            </label>
            <div className="relative">
              <input
                ref={passwordInputRef}
                id="modal-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'login' ? 'Enter your password...' : 'Create password (min 4 chars)...'}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-9 pr-10 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400"
              />
              <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {mode === 'register' && (
            <>
              <div>
                <label
                  htmlFor="modal-confirm-password"
                  className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1 font-heading"
                >
                  Confirm Password
                </label>
                <input
                  id="modal-confirm-password"
                  name="confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400"
                />
              </div>

              <div>
                <label
                  htmlFor="modal-reg-email"
                  className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1 font-heading"
                >
                  Email Address (Optional)
                </label>
                <input
                  id="modal-reg-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Optional: striker@bluelock.jp"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400"
                />
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full mt-2 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-sm tracking-wider uppercase font-heading transition-all glow-cyan-sm cursor-pointer disabled:opacity-50"
          >
            {submitting ? 'Authenticating...' : mode === 'login' ? 'Enter Command Center' : 'Create Account & Log In'}
          </button>
        </form>

        <div className="relative my-5">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-800" />
          </div>
          <div className="relative flex justify-center text-xs uppercase font-mono">
            <span className="bg-slate-900 px-3 text-slate-500">Fast Demo Access</span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleQuickDemoLogin}
          className="w-full py-2.5 rounded-xl border border-cyan-500/30 hover:border-cyan-400/70 bg-cyan-950/30 hover:bg-cyan-950/60 text-cyan-300 text-xs font-semibold tracking-wider flex items-center justify-center gap-2 transition-all font-heading"
        >
          <Sparkles className="w-4 h-4 text-cyan-400" />
          Instant Sign In as Demo Egoist (Isagi_Egoist)
        </button>

        <div className="mt-4 text-center">
          {mode === 'login' ? (
            <p className="text-xs text-slate-400">
              New recruit?{' '}
              <button
                type="button"
                onClick={() => switchMode('register')}
                className="text-cyan-400 hover:underline font-semibold font-mono"
              >
                Create an Egoist account
              </button>
            </p>
          ) : (
            <p className="text-xs text-slate-400">
              Already enrolled?{' '}
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="text-cyan-400 hover:underline font-semibold font-mono"
              >
                Log in here
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
