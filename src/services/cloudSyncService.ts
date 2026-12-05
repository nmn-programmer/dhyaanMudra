/**
 * Cloud Synchronization, Offline-First Outbox Queue & Data Migration Service
 * Connects Firebase Firestore with Dhyaan Mudra state, migrates Guest data,
 * queues failed/offline writes in IndexedDB for automatic retry upon reconnect,
 * and synchronizes settings, sessions, check-ins, custom rhythms, playlists,
 * breath-hold records, lung profiles, and cycle preferences.
 */

import {
  db,
  doc,
  setDoc,
  collection,
  getDocs,
  getDoc,
  deleteDoc,
  writeBatch,
  serverTimestamp,
  query,
  limit,
  orderBy,
  OperationType,
  buildFirestoreErrorInfo,
} from '../firebase/firebase';
import {
  AppSettings,
  AuthUser,
  BreathHoldRecord,
  BreathworkPlaylist,
  CyclePreferences,
  LungProfile,
  SessionCheckIn,
  SessionRecord,
  Technique,
  UserStats,
} from '../types/breathwork';
import {
  dumpGuestData,
  enqueueSyncItem,
  getPendingSyncItems,
  OutboxOperation,
  removeSyncItem,
  SyncOutboxItem,
} from '../utils/indexedDb';
import {
  loadBreathHoldRecords,
  loadCustomPlaylists,
  loadCustomTechniques,
  loadCyclePreferences,
  loadLungProfile,
  loadSettings,
  loadUserStats,
  sanitizeLungProfile,
  sanitizeSettings,
  saveBreathHoldRecords,
  saveCustomPlaylists,
  saveCustomTechniques,
  saveCyclePreferences,
  saveLungProfile,
  saveSettings,
  saveUserStats,
} from '../utils/storage';

export class CloudSyncService {
  private static instance: CloudSyncService;
  private currentUid: string | null = null;
  private isFlushing = false;

  private constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        void this.flushOutbox();
      });
    }
  }

  public static getInstance(): CloudSyncService {
    if (!CloudSyncService.instance) {
      CloudSyncService.instance = new CloudSyncService();
    }
    return CloudSyncService.instance;
  }

  public setUser(user: AuthUser | null) {
    this.currentUid = user && !user.isGuest ? user.uid : null;
    if (this.currentUid && typeof navigator !== 'undefined' && navigator.onLine) {
      void this.flushOutbox();
    }
  }

  private async enqueueFailure(operation: OutboxOperation, payload: unknown): Promise<void> {
    if (!this.currentUid) return;
    const item: SyncOutboxItem = {
      id: `out_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      uid: this.currentUid,
      operation,
      payload,
      createdAt: Date.now(),
    };
    await enqueueSyncItem(item);
  }

  private isOffline(): boolean {
    return typeof navigator !== 'undefined' && navigator.onLine === false;
  }

  /**
   * Flushes any queued offline writes to Firestore in FIFO chronological order.
   */
  public async flushOutbox(): Promise<number> {
    if (!this.currentUid || this.isFlushing || this.isOffline()) return 0;
    this.isFlushing = true;
    const uid = this.currentUid;
    let flushedCount = 0;

    try {
      const pending = await getPendingSyncItems(uid);
      for (const item of pending) {
        if (this.currentUid !== uid || this.isOffline()) break;
        const ok = await this.executeOutboxItem(uid, item);
        if (ok) {
          await removeSyncItem(item.id);
          flushedCount++;
        } else {
          break;
        }
      }
    } finally {
      this.isFlushing = false;
    }

    return flushedCount;
  }

  private async executeOutboxItem(uid: string, item: SyncOutboxItem): Promise<boolean> {
    try {
      switch (item.operation) {
        case 'session': {
          const { session, updatedStats } = item.payload as {
            session: SessionRecord;
            updatedStats: UserStats;
          };
          await this.writeCompletedSession(uid, session, updatedStats);
          return true;
        }
        case 'sessionCheckIn': {
          const { sessionId, checkIn } = item.payload as {
            sessionId: string;
            checkIn: SessionCheckIn;
          };
          await setDoc(
            doc(db, 'users', uid, 'sessions', sessionId),
            { checkIn, updatedAt: serverTimestamp() },
            { merge: true }
          );
          return true;
        }
        case 'settings': {
          const settings = item.payload as AppSettings;
          await setDoc(
            doc(db, 'users', uid, 'settings', 'current'),
            { ...settings, updatedAt: serverTimestamp() },
            { merge: true }
          );
          return true;
        }
        case 'lungProfile': {
          const profile = item.payload as LungProfile;
          await setDoc(
            doc(db, 'users', uid, 'profile', 'lung_profile'),
            {
              ageGroup: profile.ageGroup,
              gender: profile.gender,
              activityLevel: profile.activityLevel,
              updatedAt: profile.updatedAt || Date.now(),
            },
            { merge: true }
          );
          return true;
        }
        case 'breathHold': {
          const record = item.payload as BreathHoldRecord;
          await setDoc(doc(db, 'users', uid, 'breath_hold_tests', record.id), record, { merge: true });
          return true;
        }
        case 'deleteBreathHold': {
          const { id } = item.payload as { id: string };
          await deleteDoc(doc(db, 'users', uid, 'breath_hold_tests', id));
          return true;
        }
        case 'customTechnique': {
          const technique = item.payload as Technique;
          await setDoc(doc(db, 'users', uid, 'custom_techniques', technique.id), {
            ...technique,
            isCustom: true,
            updatedAt: serverTimestamp(),
          });
          return true;
        }
        case 'deleteCustomTechnique': {
          const { id } = item.payload as { id: string };
          await deleteDoc(doc(db, 'users', uid, 'custom_techniques', id));
          return true;
        }
        case 'customPlaylist': {
          const playlist = item.payload as BreathworkPlaylist;
          await setDoc(doc(db, 'users', uid, 'custom_playlists', playlist.id), {
            ...playlist,
            isCustom: true,
            updatedAt: serverTimestamp(),
          });
          return true;
        }
        case 'deleteCustomPlaylist': {
          const { id } = item.payload as { id: string };
          await deleteDoc(doc(db, 'users', uid, 'custom_playlists', id));
          return true;
        }
        default:
          return true;
      }
    } catch {
      return false;
    }
  }

  /**
   * Migrates Guest offline records (IndexedDB / LocalStorage) to Cloud Firestore.
   */
  public async migrateGuestDataToCloud(
    user: AuthUser
  ): Promise<{ migratedSessions: number; migratedCustoms: number }> {
    if (!user || user.isGuest) return { migratedSessions: 0, migratedCustoms: 0 };
    const uid = user.uid;

    try {
      const guestDump = await dumpGuestData();
      const localCustoms: Technique[] =
        guestDump?.customTechniques && guestDump.customTechniques.length > 0
          ? guestDump.customTechniques
          : loadCustomTechniques();
      const localPlaylists: BreathworkPlaylist[] =
        guestDump?.customPlaylists && guestDump.customPlaylists.length > 0
          ? guestDump.customPlaylists
          : loadCustomPlaylists();
      const localStats: UserStats =
        guestDump?.stats && typeof guestDump.stats === 'object'
          ? guestDump.stats
          : loadUserStats();
      const localSettings: AppSettings =
        guestDump?.settings && typeof guestDump.settings === 'object'
          ? guestDump.settings
          : loadSettings();
      const localLungProfile: LungProfile =
        guestDump?.lungProfile && typeof guestDump.lungProfile === 'object'
          ? guestDump.lungProfile
          : loadLungProfile();
      const localHoldTests: BreathHoldRecord[] =
        guestDump?.breathHoldTests && guestDump.breathHoldTests.length > 0
          ? guestDump.breathHoldTests
          : loadBreathHoldRecords();
      const localCyclePrefs: CyclePreferences = loadCyclePreferences();

      const userDocRef = doc(db, 'users', uid);
      await setDoc(
        userDocRef,
        {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
          photoURL: user.photoURL,
          lastActiveAt: serverTimestamp(),
        },
        { merge: true }
      );

      const batch = writeBatch(db);
      let sessionCount = 0;
      let customCount = 0;

      batch.set(
        doc(db, 'users', uid, 'settings', 'current'),
        { ...localSettings, updatedAt: serverTimestamp() },
        { merge: true }
      );
      batch.set(
        doc(db, 'users', uid, 'settings', 'cycle_preferences'),
        { ...localCyclePrefs, updatedAt: serverTimestamp() },
        { merge: true }
      );
      batch.set(
        doc(db, 'users', uid, 'profile', 'lung_profile'),
        {
          ageGroup: localLungProfile.ageGroup,
          gender: localLungProfile.gender,
          activityLevel: localLungProfile.activityLevel,
          updatedAt: localLungProfile.updatedAt || Date.now(),
        },
        { merge: true }
      );

      for (const ct of localCustoms.slice(0, 50)) {
        batch.set(
          doc(db, 'users', uid, 'custom_techniques', ct.id),
          { ...ct, isCustom: true, syncedAt: serverTimestamp() },
          { merge: true }
        );
        customCount++;
      }

      for (const pl of localPlaylists.slice(0, 30)) {
        batch.set(
          doc(db, 'users', uid, 'custom_playlists', pl.id),
          { ...pl, isCustom: true, syncedAt: serverTimestamp() },
          { merge: true }
        );
      }

      for (const session of (localStats.history || []).slice(0, 100)) {
        batch.set(
          doc(db, 'users', uid, 'sessions', session.id),
          { ...session, syncedAt: serverTimestamp() },
          { merge: true }
        );
        sessionCount++;
      }

      for (const test of localHoldTests.slice(0, 100)) {
        batch.set(doc(db, 'users', uid, 'breath_hold_tests', test.id), test, { merge: true });
      }

      batch.set(
        doc(db, 'users', uid, 'stats', 'summary'),
        {
          totalMinutes: localStats.totalMinutes,
          totalSessions: localStats.totalSessions,
          currentStreak: localStats.currentStreak,
          lastActiveDate: localStats.lastActiveDate,
          totalHoldSeconds: localStats.totalHoldSeconds ?? 0,
          unlockedAchievements: localStats.unlockedAchievements ?? [],
          graceDaysUsedDates: localStats.graceDaysUsedDates ?? [],
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      await batch.commit();
      return { migratedSessions: sessionCount, migratedCustoms: customCount };
    } catch (err) {
      console.warn('Cloud migration diagnostic:', buildFirestoreErrorInfo(err, OperationType.WRITE, `users/${uid}`));
      return { migratedSessions: 0, migratedCustoms: 0 };
    }
  }

  /**
   * Fetches latest user data from Firestore when signing in (flushing any pending outbox first).
   */
  public async pullUserDataFromCloud(uid: string): Promise<{
    settings?: AppSettings;
    customTechniques?: Technique[];
    customPlaylists?: BreathworkPlaylist[];
    stats?: UserStats;
    lungProfile?: LungProfile;
    breathHoldRecords?: BreathHoldRecord[];
    cyclePreferences?: CyclePreferences;
  } | null> {
    try {
      await this.flushOutbox();

      const [
        settingsSnap,
        cycleSnap,
        statsSnap,
        profileSnap,
        customsSnap,
        playlistsSnap,
        sessionsSnap,
        holdTestsSnap,
      ] = await Promise.all([
        getDoc(doc(db, 'users', uid, 'settings', 'current')),
        getDoc(doc(db, 'users', uid, 'settings', 'cycle_preferences')),
        getDoc(doc(db, 'users', uid, 'stats', 'summary')),
        getDoc(doc(db, 'users', uid, 'profile', 'lung_profile')),
        getDocs(query(collection(db, 'users', uid, 'custom_techniques'), limit(50))),
        getDocs(query(collection(db, 'users', uid, 'custom_playlists'), limit(30))),
        getDocs(query(collection(db, 'users', uid, 'sessions'), orderBy('timestamp', 'desc'), limit(150))),
        getDocs(query(collection(db, 'users', uid, 'breath_hold_tests'), orderBy('timestamp', 'desc'), limit(100))),
      ]);

      const cloudSettings = settingsSnap.exists()
        ? sanitizeSettings(settingsSnap.data() as Record<string, unknown>)
        : undefined;

      const cyclePreferences = cycleSnap.exists()
        ? (cycleSnap.data() as CyclePreferences)
        : undefined;

      const lungProfile = profileSnap.exists()
        ? sanitizeLungProfile(profileSnap.data())
        : undefined;

      const customTechniques: Technique[] = [];
      customsSnap.forEach(docSnap => {
        customTechniques.push(docSnap.data() as Technique);
      });

      const customPlaylists: BreathworkPlaylist[] = [];
      playlistsSnap.forEach(docSnap => {
        customPlaylists.push(docSnap.data() as BreathworkPlaylist);
      });

      const sessions: SessionRecord[] = [];
      sessionsSnap.forEach(docSnap => {
        sessions.push(docSnap.data() as SessionRecord);
      });
      sessions.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));

      const breathHoldRecords: BreathHoldRecord[] = [];
      holdTestsSnap.forEach(docSnap => {
        breathHoldRecords.push(docSnap.data() as BreathHoldRecord);
      });
      breathHoldRecords.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));

      const statsData = statsSnap.exists() ? statsSnap.data() : null;
      const stats: UserStats = {
        totalMinutes: statsData?.totalMinutes ?? 0,
        totalSessions: statsData?.totalSessions ?? sessions.length,
        currentStreak: statsData?.currentStreak ?? 0,
        lastActiveDate: statsData?.lastActiveDate ?? null,
        totalHoldSeconds: statsData?.totalHoldSeconds ?? 0,
        history: sessions,
        unlockedAchievements: statsData?.unlockedAchievements ?? [],
        graceDaysUsedDates: statsData?.graceDaysUsedDates ?? [],
      };

      if (cloudSettings) saveSettings(cloudSettings);
      if (cyclePreferences) saveCyclePreferences(cyclePreferences);
      if (lungProfile) saveLungProfile(lungProfile);
      if (customTechniques.length > 0) saveCustomTechniques(customTechniques);
      if (customPlaylists.length > 0) saveCustomPlaylists(customPlaylists);
      if (sessions.length > 0 || statsData) saveUserStats(stats);
      if (breathHoldRecords.length > 0) saveBreathHoldRecords(breathHoldRecords);

      return {
        settings: cloudSettings,
        customTechniques,
        customPlaylists,
        stats,
        lungProfile,
        breathHoldRecords,
        cyclePreferences,
      };
    } catch (err) {
      console.warn('Cloud pull diagnostic:', buildFirestoreErrorInfo(err, OperationType.GET, `users/${uid}`));
      return null;
    }
  }

  /**
   * Pushes an imported local JSON snapshot to Firestore when signed in.
   */
  public async syncFullLocalSnapshotToCloud(): Promise<void> {
    if (!this.currentUid) return;
    const uid = this.currentUid;
    try {
      const settings = loadSettings();
      const stats = loadUserStats();
      const customs = loadCustomTechniques();
      const playlists = loadCustomPlaylists();
      const cyclePrefs = loadCyclePreferences();
      const lungProfile = loadLungProfile();
      const holdRecords = loadBreathHoldRecords();

      const batch = writeBatch(db);
      batch.set(doc(db, 'users', uid, 'settings', 'current'), { ...settings, updatedAt: serverTimestamp() }, { merge: true });
      batch.set(doc(db, 'users', uid, 'settings', 'cycle_preferences'), { ...cyclePrefs, updatedAt: serverTimestamp() }, { merge: true });
      batch.set(
        doc(db, 'users', uid, 'profile', 'lung_profile'),
        {
          ageGroup: lungProfile.ageGroup,
          gender: lungProfile.gender,
          activityLevel: lungProfile.activityLevel,
          updatedAt: lungProfile.updatedAt || Date.now(),
        },
        { merge: true }
      );
      batch.set(
        doc(db, 'users', uid, 'stats', 'summary'),
        {
          totalMinutes: stats.totalMinutes,
          totalSessions: stats.totalSessions,
          currentStreak: stats.currentStreak,
          lastActiveDate: stats.lastActiveDate,
          totalHoldSeconds: stats.totalHoldSeconds ?? 0,
          unlockedAchievements: stats.unlockedAchievements ?? [],
          graceDaysUsedDates: stats.graceDaysUsedDates ?? [],
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      for (const ct of customs.slice(0, 50)) {
        batch.set(doc(db, 'users', uid, 'custom_techniques', ct.id), { ...ct, isCustom: true, syncedAt: serverTimestamp() }, { merge: true });
      }
      for (const pl of playlists.slice(0, 30)) {
        batch.set(doc(db, 'users', uid, 'custom_playlists', pl.id), { ...pl, isCustom: true, syncedAt: serverTimestamp() }, { merge: true });
      }
      for (const sess of stats.history.slice(0, 100)) {
        batch.set(doc(db, 'users', uid, 'sessions', sess.id), { ...sess, syncedAt: serverTimestamp() }, { merge: true });
      }
      for (const test of holdRecords.slice(0, 100)) {
        batch.set(doc(db, 'users', uid, 'breath_hold_tests', test.id), test, { merge: true });
      }

      await batch.commit();
    } catch (err) {
      console.warn('Cloud snapshot sync diagnostic:', buildFirestoreErrorInfo(err, OperationType.WRITE, `users/${uid}`));
    }
  }

  private async writeCompletedSession(
    uid: string,
    session: SessionRecord,
    updatedStats: UserStats
  ): Promise<void> {
    const batch = writeBatch(db);
    const sessionRef = doc(db, 'users', uid, 'sessions', session.id);
    batch.set(sessionRef, {
      ...session,
      syncedAt: serverTimestamp(),
    });

    const statsRef = doc(db, 'users', uid, 'stats', 'summary');
    batch.set(
      statsRef,
      {
        totalMinutes: updatedStats.totalMinutes,
        totalSessions: updatedStats.totalSessions,
        currentStreak: updatedStats.currentStreak,
        lastActiveDate: updatedStats.lastActiveDate,
        totalHoldSeconds: updatedStats.totalHoldSeconds ?? 0,
        unlockedAchievements: updatedStats.unlockedAchievements ?? [],
        graceDaysUsedDates: updatedStats.graceDaysUsedDates ?? [],
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    await batch.commit();
  }

  public async syncCompletedSession(session: SessionRecord, updatedStats: UserStats): Promise<void> {
    if (!this.currentUid) return;
    if (this.isOffline()) {
      await this.enqueueFailure('session', { session, updatedStats });
      return;
    }

    try {
      await this.writeCompletedSession(this.currentUid, session, updatedStats);
    } catch (err) {
      console.warn('Cloud session sync queued to outbox:', buildFirestoreErrorInfo(err, OperationType.WRITE, `users/${this.currentUid}/sessions`));
      await this.enqueueFailure('session', { session, updatedStats });
    }
  }

  public async syncSessionCheckIn(sessionId: string, checkIn: SessionCheckIn): Promise<void> {
    if (!this.currentUid) return;
    if (this.isOffline()) {
      await this.enqueueFailure('sessionCheckIn', { sessionId, checkIn });
      return;
    }

    try {
      await setDoc(
        doc(db, 'users', this.currentUid, 'sessions', sessionId),
        { checkIn, updatedAt: serverTimestamp() },
        { merge: true }
      );
    } catch (err) {
      console.warn('Cloud check-in sync queued:', buildFirestoreErrorInfo(err, OperationType.UPDATE, `users/${this.currentUid}/sessions/${sessionId}`));
      await this.enqueueFailure('sessionCheckIn', { sessionId, checkIn });
    }
  }

  public async syncSettings(settings: AppSettings): Promise<void> {
    if (!this.currentUid) return;
    if (this.isOffline()) {
      await this.enqueueFailure('settings', settings);
      return;
    }
    try {
      const ref = doc(db, 'users', this.currentUid, 'settings', 'current');
      await setDoc(ref, { ...settings, updatedAt: serverTimestamp() }, { merge: true });
    } catch (err) {
      console.warn('Cloud settings sync queued:', buildFirestoreErrorInfo(err, OperationType.WRITE, `users/${this.currentUid}/settings`));
      await this.enqueueFailure('settings', settings);
    }
  }

  public async syncLungProfile(profile: LungProfile): Promise<void> {
    if (!this.currentUid) return;
    if (this.isOffline()) {
      await this.enqueueFailure('lungProfile', profile);
      return;
    }
    try {
      const ref = doc(db, 'users', this.currentUid, 'profile', 'lung_profile');
      await setDoc(
        ref,
        {
          ageGroup: profile.ageGroup,
          gender: profile.gender,
          activityLevel: profile.activityLevel,
          updatedAt: profile.updatedAt || Date.now(),
        },
        { merge: true }
      );
    } catch (err) {
      console.warn('Cloud lung profile sync queued:', buildFirestoreErrorInfo(err, OperationType.WRITE, `users/${this.currentUid}/profile`));
      await this.enqueueFailure('lungProfile', profile);
    }
  }

  public async syncBreathHoldRecord(record: BreathHoldRecord): Promise<void> {
    if (!this.currentUid) return;
    if (this.isOffline()) {
      await this.enqueueFailure('breathHold', record);
      return;
    }
    try {
      const ref = doc(db, 'users', this.currentUid, 'breath_hold_tests', record.id);
      await setDoc(ref, record, { merge: true });
    } catch (err) {
      console.warn('Cloud breath-hold sync queued:', buildFirestoreErrorInfo(err, OperationType.WRITE, `users/${this.currentUid}/breath_hold_tests`));
      await this.enqueueFailure('breathHold', record);
    }
  }

  public async deleteBreathHoldRecordFromCloud(id: string): Promise<void> {
    if (!this.currentUid) return;
    if (this.isOffline()) {
      await this.enqueueFailure('deleteBreathHold', { id });
      return;
    }
    try {
      await deleteDoc(doc(db, 'users', this.currentUid, 'breath_hold_tests', id));
    } catch (err) {
      console.warn('Cloud breath-hold delete queued:', buildFirestoreErrorInfo(err, OperationType.DELETE, `users/${this.currentUid}/breath_hold_tests/${id}`));
      await this.enqueueFailure('deleteBreathHold', { id });
    }
  }

  public async syncCustomTechnique(technique: Technique): Promise<void> {
    if (!this.currentUid) return;
    if (this.isOffline()) {
      await this.enqueueFailure('customTechnique', technique);
      return;
    }
    try {
      const ref = doc(db, 'users', this.currentUid, 'custom_techniques', technique.id);
      await setDoc(ref, { ...technique, isCustom: true, updatedAt: serverTimestamp() });
    } catch (err) {
      console.warn('Cloud custom technique sync queued:', buildFirestoreErrorInfo(err, OperationType.WRITE, `users/${this.currentUid}/custom_techniques`));
      await this.enqueueFailure('customTechnique', technique);
    }
  }

  public async deleteCustomTechnique(id: string): Promise<void> {
    if (!this.currentUid) return;
    if (this.isOffline()) {
      await this.enqueueFailure('deleteCustomTechnique', { id });
      return;
    }
    try {
      const ref = doc(db, 'users', this.currentUid, 'custom_techniques', id);
      await deleteDoc(ref);
    } catch (err) {
      console.warn('Cloud custom technique delete queued:', buildFirestoreErrorInfo(err, OperationType.DELETE, `users/${this.currentUid}/custom_techniques/${id}`));
      await this.enqueueFailure('deleteCustomTechnique', { id });
    }
  }

  public async syncCustomPlaylist(playlist: BreathworkPlaylist): Promise<void> {
    if (!this.currentUid) return;
    if (this.isOffline()) {
      await this.enqueueFailure('customPlaylist', playlist);
      return;
    }
    try {
      const ref = doc(db, 'users', this.currentUid, 'custom_playlists', playlist.id);
      await setDoc(ref, { ...playlist, isCustom: true, updatedAt: serverTimestamp() });
    } catch (err) {
      console.warn('Cloud custom playlist sync queued:', buildFirestoreErrorInfo(err, OperationType.WRITE, `users/${this.currentUid}/custom_playlists`));
      await this.enqueueFailure('customPlaylist', playlist);
    }
  }

  public async deleteCustomPlaylist(id: string): Promise<void> {
    if (!this.currentUid) return;
    if (this.isOffline()) {
      await this.enqueueFailure('deleteCustomPlaylist', { id });
      return;
    }
    try {
      await deleteDoc(doc(db, 'users', this.currentUid, 'custom_playlists', id));
    } catch (err) {
      console.warn('Cloud custom playlist delete queued:', buildFirestoreErrorInfo(err, OperationType.DELETE, `users/${this.currentUid}/custom_playlists/${id}`));
      await this.enqueueFailure('deleteCustomPlaylist', { id });
    }
  }
}

export const cloudSync = CloudSyncService.getInstance();
