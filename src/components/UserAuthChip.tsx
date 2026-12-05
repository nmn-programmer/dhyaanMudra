import React, { useState, useRef, useEffect } from 'react';
import {
  Cloud,
  HardDrive,
  LogIn,
  LogOut,
  ChevronDown,
  Database,
  Download,
  Upload,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAnimatedPresence } from '../hooks/useAnimatedPresence';
import { downloadSanctuaryBackup, importDataFromJSON } from '../utils/storage';
import { cloudSync } from '../services/cloudSyncService';

interface UserAuthChipProps {
  onOpenAuthModal: () => void;
  onDataRestored?: () => void;
  placement?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';
  compact?: boolean;
}

export const UserAuthChip: React.FC<UserAuthChipProps> = ({
  onOpenAuthModal,
  onDataRestored,
  placement = 'bottom-right',
  compact = false,
}) => {
  const { user, signOut, loading, isAuthenticating } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const { shouldRender: shouldRenderMenu, isClosing: isClosingMenu } = useAnimatedPresence(isOpen, 160);
  const [backupStatus, setBackupStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  if (loading) {
    return (
      <div className="w-9 h-9 rounded-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)]" />
    );
  }

  const isGuest = !user || user.isGuest;

  const placementClass = {
    'top-right': 'bottom-full mb-2 left-0',
    'top-left': 'bottom-full mb-2 right-0',
    'bottom-right': 'top-full mt-2 right-0',
    'bottom-left': 'top-full mt-2 left-0',
  }[placement];

  const handleExportAll = () => {
    downloadSanctuaryBackup();
    setBackupStatus({
      type: 'ok',
      text: 'All data exported as JSON backup.',
    });
    window.setTimeout(() => setBackupStatus(null), 4000);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (event) => {
      const raw = event.target?.result as string;
      const ok = importDataFromJSON(raw);
      if (ok) {
        if (!isGuest) {
          await cloudSync.syncFullLocalSnapshotToCloud();
        }
        onDataRestored?.();
        setBackupStatus({
          type: 'ok',
          text: isGuest
            ? 'Backup restored to this device.'
            : 'Backup restored & synced to cloud.',
        });
      } else {
        setBackupStatus({
          type: 'err',
          text: 'Invalid backup file. Choose a Dhyaan Mudra JSON file.',
        });
      }
      window.setTimeout(() => setBackupStatus(null), 4500);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const opensUpward = placement.startsWith('top');
  const chevronRotationClass = opensUpward
    ? isOpen
      ? 'rotate-0 text-[var(--accent)]'
      : 'rotate-180'
    : isOpen
      ? 'rotate-180 text-[var(--accent)]'
      : 'rotate-0';

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        className={`${
          compact ? 'min-h-[38px] px-2' : 'min-h-[38px] px-2.5'
        } flex items-center gap-1.5 sm:gap-2 py-1 rounded-full bg-[var(--surface)] hover:bg-[var(--surface-hover)] border border-[var(--border-hairline)] shadow-[var(--shadow-card)] text-xs text-[var(--ink-primary)] transition active:scale-95 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]`}
        title={isGuest ? 'Offline Guest Mode (IndexedDB)' : `Cloud Synced (${user?.email})`}
        aria-label={isGuest ? 'Account and backup menu (Guest)' : `Account menu (${user?.displayName || 'Cloud'})`}
      >
        {user?.photoURL ? (
          <img
            src={user.photoURL}
            alt={user.displayName || 'User'}
            referrerPolicy="no-referrer"
            className="w-5 h-5 rounded-full object-cover"
          />
        ) : (
          <div className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold bg-[var(--accent-soft)] text-[var(--accent-ink)]">
            {user?.displayName ? user.displayName.charAt(0).toUpperCase() : isGuest ? 'G' : 'U'}
          </div>
        )}

        {!compact && (
          <span className="hidden sm:inline text-xs font-medium text-[var(--ink-secondary)]">
            {isGuest ? 'Guest' : user?.displayName || 'Cloud'}
          </span>
        )}

        <ChevronDown
          className={`w-3.5 h-3.5 text-[var(--ink-muted)] transition-transform duration-200 ease-apple ${chevronRotationClass}`}
        />
      </button>

      {shouldRenderMenu && (
        <div
          className={`absolute ${placementClass} w-72 max-w-[calc(100vw-32px)] rounded-2xl bg-[var(--surface)] border border-[var(--border-hairline)] p-3.5 shadow-[var(--shadow-elevated)] z-50 ${
            isClosingMenu ? 'animate-fade-out-scale pointer-events-none' : 'animate-fade-scale'
          }`}
        >
          <div className="flex items-center gap-2.5 pb-2.5 border-b border-[var(--border-hairline)]">
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt="Profile"
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full object-cover"
              />
            ) : (
              <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold bg-[var(--accent-soft)] text-[var(--accent-ink)]">
                {user?.displayName ? user.displayName.charAt(0).toUpperCase() : isGuest ? 'G' : 'U'}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-[var(--ink-primary)] truncate">
                {isGuest ? 'Guest Practitioner' : user?.displayName || 'Practitioner'}
              </div>
              <div className="text-[11px] text-[var(--ink-muted)] truncate">
                {isGuest ? 'Saved locally on this device' : user?.email}
              </div>
            </div>
          </div>

          <div className="my-2.5 p-2.5 rounded-xl bg-[var(--surface-subtle)] shadow-[var(--shadow-inset)] text-xs space-y-1">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-medium text-[var(--ink-primary)]">
                {isGuest ? (
                  <HardDrive className="w-3.5 h-3.5 text-[var(--accent)]" />
                ) : (
                  <Cloud className="w-3.5 h-3.5 text-[var(--accent)]" />
                )}
                <span>{isGuest ? 'Local Storage' : 'Cloud Sync'}</span>
              </span>
              <span className="text-[11px] font-medium text-[var(--accent-ink)]">
                {isGuest ? 'Offline' : 'Active'}
              </span>
            </div>
            <p className="text-[11px] text-[var(--ink-secondary)] leading-snug">
              {isGuest
                ? 'Streaks and custom rhythms are stored safely in IndexedDB.'
                : 'Your streaks, breath-hold records, and patterns sync across devices.'}
            </p>
          </div>

          {/* Direct Data Export / Import inside Profile Popover */}
          <div className="mb-2.5 p-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[var(--ink-primary)] flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>Data Backup</span>
              </span>
              <span className="text-[10px] text-[var(--ink-muted)]">JSON</span>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={handleExportAll}
                className="py-1.5 px-2.5 rounded-lg bg-[var(--surface)] hover:bg-[var(--surface-active)] border border-[var(--border-hairline)] text-[11px] font-semibold text-[var(--ink-primary)] flex items-center justify-center gap-1.5 transition active:scale-98"
              >
                <Download className="w-3 h-3 text-[var(--accent)]" />
                <span>Export All</span>
              </button>

              <label className="py-1.5 px-2.5 rounded-lg bg-[var(--surface)] hover:bg-[var(--surface-active)] border border-[var(--border-hairline)] text-[11px] font-semibold text-[var(--ink-primary)] flex items-center justify-center gap-1.5 transition cursor-pointer active:scale-98">
                <Upload className="w-3 h-3 text-[var(--accent)]" />
                <span>Import</span>
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={handleImportFile}
                  className="hidden"
                />
              </label>
            </div>

            {backupStatus && (
              <div
                className={`p-2 rounded-lg border text-[11px] flex items-start gap-1.5 ${
                  backupStatus.type === 'ok'
                    ? 'bg-[var(--surface-active)] border-[var(--border-strong)] text-[var(--accent-ink)]'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-500 dark:text-rose-300'
                }`}
              >
                {backupStatus.type === 'ok' ? (
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                )}
                <span className="leading-snug">{backupStatus.text}</span>
              </div>
            )}
          </div>

          {isGuest ? (
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                onOpenAuthModal();
              }}
              className="w-full py-2 px-3 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-[var(--shadow-cta)] transition active:scale-98"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In &amp; Cloud Backup</span>
            </button>
          ) : (
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onOpenAuthModal();
                }}
                className="w-full py-2 px-3 rounded-xl bg-[var(--surface-active)] hover:bg-[var(--surface-hover)] border border-[var(--border-strong)] text-[var(--accent-ink)] text-xs font-semibold flex items-center justify-center gap-2 transition active:scale-98"
              >
                <Database className="w-3.5 h-3.5" />
                <span>Profile &amp; Export/Import Modal</span>
              </button>

              <button
                type="button"
                onClick={async () => {
                  setIsOpen(false);
                  await signOut();
                }}
                disabled={isAuthenticating}
                className="w-full py-2 px-3 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-active)] text-[var(--ink-primary)] text-xs font-medium flex items-center justify-center gap-2 transition active:scale-98"
              >
                <LogOut className="w-3.5 h-3.5 text-[var(--ink-secondary)]" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
