import React, { useState } from 'react';
import {
  X, Mail, Lock, User as UserIcon, Eye, EyeOff,
  AlertCircle, HardDrive, Cloud, ArrowRight
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { DhyaanMudraLogo } from './DhyaanMudraLogo';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultTab?: 'signin' | 'signup';
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  defaultTab = 'signin',
}) => {
  const {
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    continueAsGuest,
    isAuthenticating,
    authError,
    clearAuthError
  } = useAuth();

  const [tab, setTab] = useState<'signin' | 'signup'>(defaultTab);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (tab === 'signin') {
      const success = await signInWithEmail(email, password);
      if (success) onClose();
    } else {
      const success = await signUpWithEmail(email, password, displayName);
      if (success) onClose();
    }
  };

  const handleGoogleSignIn = async () => {
    const success = await signInWithGoogle();
    if (success) onClose();
  };

  const handleGuest = () => {
    continueAsGuest();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--scrim)] backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="relative w-full max-w-md bg-[var(--surface)] border border-[var(--border-hairline)] rounded-3xl p-6 sm:p-8 shadow-2xl overflow-hidden animate-sheet-in"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign in dialog"
          className="absolute top-5 right-5 p-2 rounded-full bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] transition"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="text-center mb-6">
          <DhyaanMudraLogo size={48} className="mx-auto rounded-2xl mb-3" />
          <h2 className="text-xl font-semibold text-[var(--ink-primary)] tracking-tight font-serif-display">
            {tab === 'signin' ? 'Welcome to Dhyaan Mudra' : 'Create Your Cloud Sanctuary'}
          </h2>
          <p className="text-xs text-[var(--ink-secondary)] mt-1">
            {tab === 'signin'
              ? 'Sign in to sync streaks and custom rhythms across devices'
              : 'Save your routines and progress securely to the cloud'}
          </p>
        </div>

        {isAuthenticating ? (
          <div className="py-12 flex flex-col items-center justify-center text-center space-y-3">
            <div className="w-14 h-14 rounded-full bg-[var(--accent)] flex items-center justify-center shadow-lg">
              <Cloud className="w-7 h-7 text-white" />
            </div>
            <div>
              <p className="text-sm font-medium text-[var(--ink-primary)]">Synchronizing Sanctuary...</p>
              <p className="text-xs text-[var(--ink-secondary)] mt-0.5">Connecting with cloud storage</p>
            </div>
          </div>
        ) : (
          <>
            {authError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-2 text-rose-500 dark:text-rose-300 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isAuthenticating}
              className="w-full min-h-[42px] py-2.5 px-4 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-active)] border border-[var(--border-hairline)] text-[var(--ink-primary)] font-medium text-xs flex items-center justify-center gap-2.5 transition active:scale-98"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.66v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.15Z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.35 24 12 24Z" />
                <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.17 0 9.96 0 12s.45 3.83 1.25 5.42l4.03-3.15Z" />
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.35 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98Z" />
              </svg>
              <span>Continue with Google</span>
            </button>

            <div className="relative my-4 flex items-center justify-center">
              <div className="w-full border-t border-[var(--border-hairline)]" />
              <span className="px-3 bg-[var(--surface)] text-xs text-[var(--ink-muted)] shrink-0">
                or with email
              </span>
              <div className="w-full border-t border-[var(--border-hairline)]" />
            </div>

            <div className="flex rounded-xl bg-[var(--surface-subtle)] p-1 mb-4">
              <button
                type="button"
                onClick={() => {
                  setTab('signin');
                  clearAuthError();
                }}
                className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition ${
                  tab === 'signin'
                    ? 'bg-[var(--surface)] text-[var(--ink-primary)] font-semibold shadow-sm'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('signup');
                  clearAuthError();
                }}
                className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition ${
                  tab === 'signup'
                    ? 'bg-[var(--surface)] text-[var(--ink-primary)] font-semibold shadow-sm'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              {tab === 'signup' && (
                <div>
                  <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                    Your Name
                  </label>
                  <div className="relative">
                    <UserIcon className="w-4 h-4 text-[var(--ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      placeholder="e.g. Alex"
                      value={displayName}
                      onChange={e => setDisplayName(e.target.value)}
                      className="w-full py-2.5 pl-10 pr-4 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] focus:border-[var(--border-strong)] text-[var(--ink-primary)] text-xs placeholder:text-[var(--ink-muted)] focus:outline-none transition"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[var(--ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    placeholder="name@domain.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="w-full py-2.5 pl-10 pr-4 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] focus:border-[var(--border-strong)] text-[var(--ink-primary)] text-xs placeholder:text-[var(--ink-muted)] focus:outline-none transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[var(--ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    placeholder="At least 6 characters"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="w-full py-2.5 pl-10 pr-10 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] focus:border-[var(--border-strong)] text-[var(--ink-primary)] text-xs placeholder:text-[var(--ink-muted)] focus:outline-none transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isAuthenticating}
                className="w-full min-h-[42px] py-2.5 mt-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white font-semibold text-xs transition active:scale-98 flex items-center justify-center gap-1.5"
              >
                <span>{tab === 'signin' ? 'Sign In' : 'Create Account'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </form>

            <div className="mt-5 pt-4 border-t border-[var(--border-hairline)] text-center">
              <button
                type="button"
                onClick={handleGuest}
                className="w-full py-2 px-3 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-active)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] text-xs flex items-center justify-center gap-2 transition"
              >
                <HardDrive className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>Continue in Offline Guest Mode</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
