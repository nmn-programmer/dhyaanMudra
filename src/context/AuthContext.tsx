import React, { createContext, useContext, useState, useEffect, useRef, useCallback, ReactNode } from 'react';
import {
  auth,
  googleProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  firebaseSignOut,
  updateProfile,
  onAuthStateChanged,
  User
} from '../firebase/firebase';
import { AppSettings, AuthUser, BreathHoldRecord, BreathworkPlaylist, CyclePreferences, LungProfile, Technique, UserStats } from '../types/breathwork';
import { cloudSync } from '../services/cloudSyncService';

export interface CloudPulledPayload {
  settings?: AppSettings;
  customTechniques?: Technique[];
  customPlaylists?: BreathworkPlaylist[];
  stats?: UserStats;
  lungProfile?: LungProfile;
  breathHoldRecords?: BreathHoldRecord[];
  cyclePreferences?: CyclePreferences;
}

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  isAuthenticating: boolean;
  authError: string | null;
  migrationMessage: string | null;
  signInWithGoogle: () => Promise<boolean>;
  signInWithEmail: (email: string, pass: string) => Promise<boolean>;
  signUpWithEmail: (email: string, pass: string, name?: string) => Promise<boolean>;
  signOut: () => Promise<void>;
  continueAsGuest: () => void;
  clearAuthError: () => void;
  clearMigrationMessage: () => void;
  registerCloudDataHandler: (handler: (data: CloudPulledPayload) => void) => () => void;
}

const GUEST_KEY = 'aetheria_guest_mode_active';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [migrationMessage, setMigrationMessage] = useState<string | null>(null);

  const cloudHandlerRef = useRef<((data: CloudPulledPayload) => void) | null>(null);
  const latestCloudDataRef = useRef<CloudPulledPayload | null>(null);

  const registerCloudDataHandler = useCallback((handler: (data: CloudPulledPayload) => void) => {
    cloudHandlerRef.current = handler;
    if (latestCloudDataRef.current) {
      handler(latestCloudDataRef.current);
      latestCloudDataRef.current = null;
    }
    return () => {
      if (cloudHandlerRef.current === handler) {
        cloudHandlerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser: User | null) => {
      if (firebaseUser) {
        const authUser: AuthUser = {
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          displayName: firebaseUser.displayName || (firebaseUser.email ? firebaseUser.email.split('@')[0] : 'Practitioner'),
          photoURL: firebaseUser.photoURL,
          isGuest: false,
          providerId: firebaseUser.providerData?.[0]?.providerId || 'password',
        };

        setUser(authUser);
        cloudSync.setUser(authUser);
        localStorage.removeItem(GUEST_KEY);

        const cloudData = await cloudSync.pullUserDataFromCloud(firebaseUser.uid);
        if (cloudData) {
          if (cloudHandlerRef.current) {
            cloudHandlerRef.current(cloudData);
          } else {
            latestCloudDataRef.current = cloudData;
          }
        }
      } else {
        setUser({
          uid: 'guest_local_user',
          email: null,
          displayName: 'Guest Practitioner',
          photoURL: null,
          isGuest: true,
        });
        cloudSync.setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signInWithGoogle = async (): Promise<boolean> => {
    setIsAuthenticating(true);
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (result.user) {
        const authUser: AuthUser = {
          uid: result.user.uid,
          email: result.user.email,
          displayName: result.user.displayName,
          photoURL: result.user.photoURL,
          isGuest: false,
          providerId: 'google.com',
        };
        setUser(authUser);
        cloudSync.setUser(authUser);
        localStorage.removeItem(GUEST_KEY);

        const { migratedSessions, migratedCustoms } = await cloudSync.migrateGuestDataToCloud(authUser);
        if (migratedSessions > 0 || migratedCustoms > 0) {
          setMigrationMessage(`Synced ${migratedSessions} offline session(s) and custom rhythms to your cloud account.`);
        }

        const cloudData = await cloudSync.pullUserDataFromCloud(authUser.uid);
        if (cloudData && cloudHandlerRef.current) {
          cloudHandlerRef.current(cloudData);
        }
        return true;
      }
      return false;
    } catch (err: unknown) {
      const authErr = err as { code?: string; message?: string };
      if (authErr.code === 'auth/popup-closed-by-user') {
        setAuthError('Sign-in popup was closed before completing.');
      } else if (authErr.code === 'auth/cancelled-popup-request') {
        setAuthError('Sign-in was cancelled.');
      } else {
        setAuthError(authErr.message || 'Unable to sign in with Google. Please try again.');
      }
      return false;
    } finally {
      setIsAuthenticating(false);
    }
  };

  const signInWithEmail = async (email: string, pass: string): Promise<boolean> => {
    setIsAuthenticating(true);
    setAuthError(null);
    try {
      const result = await signInWithEmailAndPassword(auth, email, pass);
      if (result.user) {
        const authUser: AuthUser = {
          uid: result.user.uid,
          email: result.user.email,
          displayName: result.user.displayName || email.split('@')[0],
          photoURL: result.user.photoURL,
          isGuest: false,
          providerId: 'password',
        };
        setUser(authUser);
        cloudSync.setUser(authUser);
        localStorage.removeItem(GUEST_KEY);

        const { migratedSessions } = await cloudSync.migrateGuestDataToCloud(authUser);
        if (migratedSessions > 0) {
          setMigrationMessage(`Synchronized ${migratedSessions} practice records to your cloud profile.`);
        }

        const cloudData = await cloudSync.pullUserDataFromCloud(authUser.uid);
        if (cloudData && cloudHandlerRef.current) {
          cloudHandlerRef.current(cloudData);
        }
        return true;
      }
      return false;
    } catch (err: unknown) {
      const authErr = err as { code?: string; message?: string };
      if (authErr.code === 'auth/invalid-credential' || authErr.code === 'auth/user-not-found' || authErr.code === 'auth/wrong-password') {
        setAuthError('Incorrect email or password.');
      } else if (authErr.code === 'auth/invalid-email') {
        setAuthError('Please enter a valid email address.');
      } else if (authErr.code === 'auth/too-many-requests') {
        setAuthError('Too many failed attempts. Please wait a moment.');
      } else {
        setAuthError(authErr.message || 'Sign in failed. Please check your credentials.');
      }
      return false;
    } finally {
      setIsAuthenticating(false);
    }
  };

  const signUpWithEmail = async (email: string, pass: string, name?: string): Promise<boolean> => {
    setIsAuthenticating(true);
    setAuthError(null);
    try {
      const result = await createUserWithEmailAndPassword(auth, email, pass);
      if (result.user) {
        if (name && name.trim()) {
          try {
            await updateProfile(result.user, { displayName: name.trim() });
          } catch {
            // Ignore profile display name update error
          }
        }

        const authUser: AuthUser = {
          uid: result.user.uid,
          email: result.user.email,
          displayName: name?.trim() || email.split('@')[0],
          photoURL: null,
          isGuest: false,
          providerId: 'password',
        };
        setUser(authUser);
        cloudSync.setUser(authUser);
        localStorage.removeItem(GUEST_KEY);

        const { migratedSessions, migratedCustoms } = await cloudSync.migrateGuestDataToCloud(authUser);
        if (migratedSessions > 0 || migratedCustoms > 0) {
          setMigrationMessage('Your existing routines and streak were synced to your new cloud account.');
        }
        return true;
      }
      return false;
    } catch (err: unknown) {
      const authErr = err as { code?: string; message?: string };
      if (authErr.code === 'auth/email-already-in-use') {
        setAuthError('An account with this email already exists. Please sign in instead.');
      } else if (authErr.code === 'auth/weak-password') {
        setAuthError('Password should be at least 6 characters.');
      } else if (authErr.code === 'auth/invalid-email') {
        setAuthError('Please enter a valid email address.');
      } else {
        setAuthError(authErr.message || 'Registration failed. Please try again.');
      }
      return false;
    } finally {
      setIsAuthenticating(false);
    }
  };

  const signOut = async () => {
    setIsAuthenticating(true);
    try {
      await firebaseSignOut(auth);
      localStorage.setItem(GUEST_KEY, 'true');
      setUser({
        uid: 'guest_local_user',
        email: null,
        displayName: 'Guest Practitioner',
        photoURL: null,
        isGuest: true,
      });
      cloudSync.setUser(null);
    } catch (err) {
      console.error('Sign Out Error:', err);
    } finally {
      setIsAuthenticating(false);
    }
  };

  const continueAsGuest = () => {
    localStorage.setItem(GUEST_KEY, 'true');
    setUser({
      uid: 'guest_local_user',
      email: null,
      displayName: 'Guest Practitioner',
      photoURL: null,
      isGuest: true,
    });
    cloudSync.setUser(null);
  };

  const clearAuthError = () => setAuthError(null);
  const clearMigrationMessage = () => setMigrationMessage(null);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticating,
        authError,
        migrationMessage,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        signOut,
        continueAsGuest,
        clearAuthError,
        clearMigrationMessage,
        registerCloudDataHandler,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
