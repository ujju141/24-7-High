import React, { useState } from 'react';
import { X, Mail, Lock, User, ShieldCheck, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
}

type AuthTab = 'login' | 'register' | 'forgot';

export const AuthModal: React.FC<AuthModalProps> = ({ open, onClose }) => {
  const {
    loginWithGoogle,
    loginWithEmail,
    registerWithEmail,
    resetPassword,
    authLoading,
    authError,
    clearAuthError,
  } = useAuth();

  const [tab, setTab] = useState<AuthTab>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  if (!open) return null;

  const switchTab = (next: AuthTab) => {
    clearAuthError();
    setInfoMessage(null);
    setTab(next);
  };

  const handleGoogle = async () => {
    clearAuthError();
    setInfoMessage(null);
    try {
      await loginWithGoogle();
      onClose();
    } catch {
      // Handled by AuthContext
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAuthError();
    setInfoMessage(null);

    try {
      if (tab === 'login') {
        await loginWithEmail(email, password);
        onClose();
      } else if (tab === 'register') {
        await registerWithEmail(name, email, password);
        setInfoMessage('Account created. A verification link has been sent to your email address.');
      } else {
        await resetPassword(email);
        setInfoMessage('Password reset instructions sent to your email.');
      }
    } catch {
      // Handled by AuthContext
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-md bg-[#111115] border border-zinc-800 rounded-2xl p-6 sm:p-8 shadow-2xl">
        <button
          onClick={onClose}
          aria-label="Close sign in dialog"
          className="absolute top-5 right-5 text-zinc-400 hover:text-zinc-100 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="mb-6">
          <div className="text-xs font-medium tracking-widest uppercase text-amber-400 mb-1">
            24×7 HIGH Access
          </div>
          <h2 className="text-2xl font-display font-semibold text-zinc-100">
            {tab === 'login' ? 'Sign In to Lounge' : tab === 'register' ? 'Create Guest Account' : 'Reset Password'}
          </h2>
          <p className="text-sm text-zinc-400 mt-1">
            {tab === 'register'
              ? 'New registrations start with Customer access. Staff & Manager roles are provisioned by Super Admin.'
              : 'Where Every Hour Becomes an Experience.'}
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-zinc-900/90 border border-zinc-800 rounded-lg mb-5">
          <button
            type="button"
            onClick={() => switchTab('login')}
            className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              tab === 'login' ? 'bg-zinc-800 text-amber-300' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => switchTab('register')}
            className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              tab === 'register' ? 'bg-zinc-800 text-amber-300' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Register
          </button>
          <button
            type="button"
            onClick={() => switchTab('forgot')}
            className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              tab === 'forgot' ? 'bg-zinc-800 text-amber-300' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Reset
          </button>
        </div>

        {authError && (
          <div className="mb-4 flex items-start gap-2.5 p-3 rounded-lg bg-red-950/50 border border-red-900/70 text-xs text-red-200">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span>{authError}</span>
          </div>
        )}

        {infoMessage && (
          <div className="mb-4 flex items-start gap-2.5 p-3 rounded-lg bg-emerald-950/50 border border-emerald-900/70 text-xs text-emerald-200">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>{infoMessage}</span>
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogle}
          disabled={authLoading}
          className="w-full py-2.5 px-4 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 font-semibold text-sm flex items-center justify-center gap-2.5 transition-colors disabled:opacity-60 cursor-pointer"
        >
          <ShieldCheck className="w-4 h-4 text-amber-600" />
          Continue with Google
        </button>

        <div className="my-5 flex items-center gap-3">
          <div className="flex-1 h-px bg-zinc-800" />
          <span className="text-xs text-zinc-500">or with email</span>
          <div className="flex-1 h-px bg-zinc-800" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {tab === 'register' && (
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">Full Name</label>
              <div className="relative">
                <User className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aarav Mehta"
                  className="w-full pl-10 pr-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-lg text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="guest@domain.com"
                className="w-full pl-10 pr-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-lg text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          {tab !== 'forgot' && (
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-lg text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={authLoading}
            className="w-full py-2.5 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm transition-colors disabled:opacity-60 cursor-pointer"
          >
            {authLoading
              ? 'Authenticating...'
              : tab === 'login'
              ? 'Sign In'
              : tab === 'register'
              ? 'Create Account'
              : 'Send Reset Link'}
          </button>
        </form>
      </div>
    </div>
  );
};
