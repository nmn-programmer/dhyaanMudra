import React, { useRef, useState } from 'react';
import {
  X, Mail, Lock, User as UserIcon, Eye, EyeOff,
  AlertCircle, HardDrive, Cloud, ArrowRight, Download, Upload, CheckCircle2, LogOut
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { useAnimatedPresence } from '../hooks/useAnimatedPresence';
import { DhyaanMudraLogo } from './DhyaanMudraLogo';
import { downloadSanctuaryBackup, importDataFromJSON } from '../utils/storage';
import { cloudSync } from '../services/cloudSyncService';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultTab?: 'signin' | 'signup';
  onDataRestored?: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  defaultTab = 'signin',
  onDataRestored,
}) => {
  const {
    user,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    signOut,
    continueAsGuest,
    isAuthenticating,
    authError,
    clearAuthError,
  } = useAuth();

  const [tab, setTab] = useState<'signin' | 'signup'>(defaultTab);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [backupStatus, setBackupStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const modalRef = useRef<HTMLDivElement>(null);
  const { shouldRender, isClosing } = useAnimatedPresence(isOpen, 190);
  useFocusTrap(isOpen, modalRef, onClose);

  if (!shouldRender) return null;

  const isSignedIn = Boolean(user && !user.isGuest);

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

  const handleExportAll = () => {
    downloadSanctuaryBackup();
    setBackupStatus({
      type: 'ok',
      text: 'Full backup exported (sessions, breath-hold lab, custom rhythms & settings).',
    });
    setTimeout(() => setBackupStatus(null), 4000);
  };

  const handleImportAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (event) => {
      const raw = event.target?.result as string;
      const ok = importDataFromJSON(raw);
      if (ok) {
        if (isSignedIn) {
          await cloudSync.syncFullLocalSnapshotToCloud();
        }
        onDataRestored?.();
        setBackupStatus({
          type: 'ok',
          text: isSignedIn
            ? 'Backup restored and synchronized to your cloud profile.'
            : 'All sanctuary data restored from backup file.',
        });
      } else {
        setBackupStatus({
          type: 'err',
          text: 'Could not read backup file. Please verify it is a valid Dhyaanmudra. JSON export.',
        });
      }
      setTimeout(() => setBackupStatus(null), 4500);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const renderBackupControls = () => (
    <div className="mt-4 pt-3.5 border-t border-[var(--border-hairline)] space-y-2 text-left">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-[var(--ink-primary)]">
          Sanctuary Data Portability
        </span>
        <span className="text-[11px] text-[var(--ink-muted)]">JSON Export / Import</span>
      </div>
      <p className="text-[11px] text-[var(--ink-secondary)] leading-relaxed">
        Export or restore all sessions, breath-hold records, custom patterns, and preferences.
      </p>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={handleExportAll}
          className="min-h-[38px] py-2 px-3 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-active)] border border-[var(--border-hairline)] shadow-[var(--shadow-card)] text-xs font-semibold text-[var(--ink-primary)] flex items-center justify-center gap-1.5 transition"
        >
          <Download className="w-3.5 h-3.5 text-[var(--accent)]" />
          <span>Export All Data</span>
        </button>

        <label className="min-h-[38px] py-2 px-3 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-active)] border border-[var(--border-hairline)] shadow-[var(--shadow-card)] text-xs font-semibold text-[var(--ink-primary)] flex items-center justify-center gap-1.5 transition cursor-pointer">
          <Upload className="w-3.5 h-3.5 text-[var(--accent)]" />
          <span>Import Backup</span>
          <input
            type="file"
            accept=".json,application/json"
            onChange={handleImportAll}
            className="hidden"
          />
        </label>
      </div>

      {backupStatus && (
        <div
          className={`p-2.5 rounded-xl border text-xs flex items-start gap-2 ${
            backupStatus.type === 'ok'
              ? 'bg-[var(--surface-active)] border-[var(--border-strong)] text-[var(--accent-ink)]'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-500 dark:text-rose-300'
          }`}
        >
          {backupStatus.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          )}
          <span>{backupStatus.text}</span>
        </div>
      )}
    </div>
  );

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--scrim)] backdrop-blur-sm ${
        isClosing ? 'animate-backdrop-out pointer-events-none' : 'animate-backdrop-in'
      }`}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={isSignedIn ? 'Profile and Data Backup' : 'Sign in and Data Backup'}
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        onClick={e => e.stopPropagation()}
        className={`relative w-full max-w-md max-h-[90dvh] overflow-y-auto no-scrollbar bg-[var(--surface)] border border-[var(--border-hairline)] rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-[var(--shadow-elevated)] focus:outline-none ${
          isClosing ? 'animate-sheet-out' : 'animate-sheet-in'
        }`}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close profile dialog"
          className="absolute top-3.5 right-3.5 sm:top-4 sm:right-4 p-1.5 sm:p-2 rounded-full bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] transition"
        >
          <X className="w-4 h-4" />
        </button>

        {isSignedIn && user ? (
          <div className="space-y-3.5 sm:space-y-4 text-center">
            <div className="flex flex-col items-center">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Profile'}
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 sm:w-16 sm:h-16 rounded-2xl object-cover border border-[var(--border-strong)] shadow-[var(--shadow-card)] mb-2.5 sm:mb-3"
                />
              ) : (
                <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-2xl bg-[var(--accent-soft)] border border-[var(--border-strong)] text-[var(--accent-ink)] text-lg sm:text-xl font-bold flex items-center justify-center shadow-[var(--shadow-card)] mb-2.5 sm:mb-3">
                  {(user.displayName || user.email || 'U').charAt(0).toUpperCase()}
                </div>
              )}
              <h2 className="text-lg sm:text-xl font-semibold text-[var(--ink-primary)] font-serif-display">
                {user.displayName || 'Cloud Practitioner'}
              </h2>
              <p className="text-[11px] sm:text-xs text-[var(--ink-secondary)] mt-0.5">{user.email}</p>

              <div className="mt-2.5 sm:mt-3 inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-medium text-[var(--accent-ink)] px-2.5 sm:px-3 py-1 rounded-xl bg-[var(--surface-active)] border border-[var(--border-strong)]">
                <Cloud className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>Cloud Sync Active</span>
              </div>
            </div>

            {renderBackupControls()}

            <div className="pt-1.5 sm:pt-2">
              <button
                type="button"
                onClick={async () => {
                  await signOut();
                  onClose();
                }}
                disabled={isAuthenticating}
                className="w-full py-2 sm:py-2.5 px-3 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-active)] text-[var(--ink-primary)] text-xs font-medium flex items-center justify-center gap-2 transition"
              >
                <LogOut className="w-3.5 h-3.5 text-[var(--ink-secondary)]" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="text-center mb-3.5 sm:mb-4">
              <DhyaanMudraLogo size={36} className="mx-auto rounded-xl sm:rounded-2xl mb-2 sm:mb-2.5 shadow-[var(--shadow-card)]" />
              <h2 className="text-lg sm:text-xl font-semibold text-[var(--ink-primary)] tracking-tight font-serif-display">
                {tab === 'signin' ? 'Welcome to Dhyaanmudra.' : 'Create Your Cloud Sanctuary'}
              </h2>
              <p className="text-[11px] sm:text-xs text-[var(--ink-secondary)] mt-0.5 sm:mt-1">
                {tab === 'signin'
                  ? 'Sign in to sync streaks, breath-hold tests, and custom rhythms across devices'
                  : 'Save your routines and respiratory progress securely to the cloud'}
              </p>
            </div>

            {isAuthenticating ? (
              <div className="py-12 flex flex-col items-center justify-center text-center space-y-3">
                <div className="w-14 h-14 rounded-full bg-[var(--accent)] flex items-center justify-center shadow-[var(--shadow-cta)]">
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
                  className="w-full min-h-[38px] sm:min-h-[42px] py-2 sm:py-2.5 px-4 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-active)] border border-[var(--border-hairline)] shadow-[var(--shadow-card)] text-[var(--ink-primary)] font-medium text-xs flex items-center justify-center gap-2.5 transition active:scale-98"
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
                    className="w-full min-h-[38px] sm:min-h-[42px] py-2 sm:py-2.5 mt-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white font-semibold text-xs shadow-[var(--shadow-cta)] transition active:scale-98 flex items-center justify-center gap-1.5"
                  >
                    <span>{tab === 'signin' ? 'Sign In' : 'Create Account'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </form>

                <div className="mt-4 pt-4 border-t border-[var(--border-hairline)] text-center">
                  <button
                    type="button"
                    onClick={handleGuest}
                    className="w-full py-2 px-3 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-active)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] text-xs flex items-center justify-center gap-2 transition"
                  >
                    <HardDrive className="w-3.5 h-3.5 text-[var(--accent)]" />
                    <span>Continue in Offline Guest Mode</span>
                  </button>
                </div>

                {renderBackupControls()}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
};
