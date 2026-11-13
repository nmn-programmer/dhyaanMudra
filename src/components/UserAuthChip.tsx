import React, { useState, useRef, useEffect } from 'react';
import { Cloud, HardDrive, LogIn, LogOut, ChevronDown } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface UserAuthChipProps {
  onOpenAuthModal: () => void;
  placement?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';
}

export const UserAuthChip: React.FC<UserAuthChipProps> = ({
  onOpenAuthModal,
  placement = 'bottom-right',
}) => {
  const { user, signOut, loading, isAuthenticating } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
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

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="min-h-[38px] flex items-center gap-2 py-1 px-2.5 rounded-full bg-[var(--surface)] hover:bg-[var(--surface-hover)] border border-[var(--border-hairline)] text-xs text-[var(--ink-primary)] transition active:scale-95 whitespace-nowrap shrink-0"
        title={isGuest ? 'Offline Guest Mode (IndexedDB)' : `Cloud Synced (${user?.email})`}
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

        <span className="hidden sm:inline text-xs font-medium text-[var(--ink-secondary)]">
          {isGuest ? 'Guest' : user?.displayName || 'Cloud'}
        </span>

        <ChevronDown className="w-3.5 h-3.5 text-[var(--ink-muted)]" />
      </button>

      {isOpen && (
        <div className={`absolute ${placementClass} w-64 max-w-[calc(100vw-32px)] rounded-2xl bg-[var(--surface)] border border-[var(--border-hairline)] p-3.5 shadow-xl z-50 animate-fade-scale`}>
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

          <div className="my-2.5 p-2.5 rounded-xl bg-[var(--surface-subtle)] text-xs space-y-1">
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
                : 'Your streaks and patterns sync automatically across devices.'}
            </p>
          </div>

          {isGuest ? (
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                onOpenAuthModal();
              }}
              className="w-full py-2 px-3 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-semibold flex items-center justify-center gap-2 transition active:scale-98"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In to Sync</span>
            </button>
          ) : (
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
          )}
        </div>
      )}
    </div>
  );
};
