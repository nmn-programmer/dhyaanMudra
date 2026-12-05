/**
 * Cloud Synchronization & Data Migration Service
 * Connects Firebase Firestore with Dhyaan Mudra state, migrates Guest data,
 * and synchronizes settings, sessions, custom rhythms, breath-hold records,
 * lung calibration profiles, and cycle preferences.
 */

import {
  db,
  doc,
  setDoc,
  getDoc,
  collection,
  getDocs,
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
  CyclePreferences,
  LungProfile,
  SessionRecord,
  Technique,
  UserStats,
} from '../types/breathwork';
import { dumpGuestData } from '../utils/indexedDb';
import {
  loadBreathHoldRecords,
  loadCustomTechniques,
  loadCyclePreferences,
  loadLungProfile,
  loadSettings,
  loadUserStats,
  sanitizeLungProfile,
  sanitizeSettings,
  saveBreathHoldRecords,
  saveCustomTechniques,
  saveCyclePreferences,
  saveLungProfile,
  saveSettings,
  saveUserStats,
} from '../utils/storage';

export class CloudSyncService {
  private static instance: CloudSyncService;
  private currentUid: string | null = null;

  private constructor() {}

  public static getInstance(): CloudSyncService {
    if (!CloudSyncService.instance) {
      CloudSyncService.instance = new CloudSyncService();
    }
    return CloudSyncService.instance;
  }

  public setUser(user: AuthUser | null) {
    this.currentUid = user && !user.isGuest ? user.uid : null;
  }

  /**
   * Migrates Guest offline records (IndexedDB / LocalStorage) to Cloud Firestore.
   */
  public async migrateGuestDataToCloud(user: AuthUser): Promise<{ migratedSessions: number; migratedCustoms: number }> {
    if (!user || user.isGuest) return { migratedSessions: 0, migratedCustoms: 0 };
    const uid = user.uid;

    try {
      const guestDump = await dumpGuestData();
      const localCustoms: Technique[] =
        guestDump?.customTechniques && guestDump.customTechniques.length > 0
          ? guestDump.customTechniques
          : loadCustomTechniques();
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

      // 1. Settings & Cycle Preferences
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

      // 2. Lung Calibration Profile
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

      // 3. Custom Techniques
      if (localCustoms && localCustoms.length > 0) {
        for (const ct of localCustoms.slice(0, 50)) {
          const techRef = doc(db, 'users', uid, 'custom_techniques', ct.id);
          batch.set(
            techRef,
            { ...ct, isCustom: true, syncedAt: serverTimestamp() },
            { merge: true }
          );
          customCount++;
        }
      }

      // 4. Session History (bounded batch)
      if (localStats.history && localStats.history.length > 0) {
        for (const session of localStats.history.slice(0, 100)) {
          const sessRef = doc(db, 'users', uid, 'sessions', session.id);
          batch.set(
            sessRef,
            { ...session, syncedAt: serverTimestamp() },
            { merge: true }
          );
          sessionCount++;
        }
      }

      // 5. Breath Hold Assessments
      if (localHoldTests && localHoldTests.length > 0) {
        for (const test of localHoldTests.slice(0, 100)) {
          const testRef = doc(db, 'users', uid, 'breath_hold_tests', test.id);
          batch.set(testRef, test, { merge: true });
        }
      }

      // 6. Aggregate Stats & Achievements
      batch.set(
        doc(db, 'users', uid, 'stats', 'summary'),
        {
          totalMinutes: localStats.totalMinutes,
          totalSessions: localStats.totalSessions,
          currentStreak: localStats.currentStreak,
          lastActiveDate: localStats.lastActiveDate,
          totalHoldSeconds: localStats.totalHoldSeconds ?? 0,
          unlockedAchievements: localStats.unlockedAchievements ?? [],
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
   * Fetches latest user data from Firestore when signing in.
   */
  public async pullUserDataFromCloud(uid: string): Promise<{
    settings?: AppSettings;
    customTechniques?: Technique[];
    stats?: UserStats;
    lungProfile?: LungProfile;
    breathHoldRecords?: BreathHoldRecord[];
    cyclePreferences?: CyclePreferences;
  } | null> {
    try {
      const [
        settingsSnap,
        cycleSnap,
        statsSnap,
        profileSnap,
        customsSnap,
        sessionsSnap,
        holdTestsSnap,
      ] = await Promise.all([
        getDoc(doc(db, 'users', uid, 'settings', 'current')),
        getDoc(doc(db, 'users', uid, 'settings', 'cycle_preferences')),
        getDoc(doc(db, 'users', uid, 'stats', 'summary')),
        getDoc(doc(db, 'users', uid, 'profile', 'lung_profile')),
        getDocs(query(collection(db, 'users', uid, 'custom_techniques'), limit(50))),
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
      };

      if (cloudSettings) saveSettings(cloudSettings);
      if (cyclePreferences) saveCyclePreferences(cyclePreferences);
      if (lungProfile) saveLungProfile(lungProfile);
      if (customTechniques.length > 0) saveCustomTechniques(customTechniques);
      if (sessions.length > 0 || statsData) saveUserStats(stats);
      if (breathHoldRecords.length > 0) saveBreathHoldRecords(breathHoldRecords);

      return {
        settings: cloudSettings,
        customTechniques,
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
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      for (const ct of customs.slice(0, 50)) {
        batch.set(doc(db, 'users', uid, 'custom_techniques', ct.id), { ...ct, isCustom: true, syncedAt: serverTimestamp() }, { merge: true });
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

  public async syncCompletedSession(session: SessionRecord, updatedStats: UserStats): Promise<void> {
    if (!this.currentUid) return;

    try {
      const batch = writeBatch(db);
      const sessionRef = doc(db, 'users', this.currentUid, 'sessions', session.id);
      batch.set(sessionRef, {
        ...session,
        syncedAt: serverTimestamp(),
      });

      const statsRef = doc(db, 'users', this.currentUid, 'stats', 'summary');
      batch.set(
        statsRef,
        {
          totalMinutes: updatedStats.totalMinutes,
          totalSessions: updatedStats.totalSessions,
          currentStreak: updatedStats.currentStreak,
          lastActiveDate: updatedStats.lastActiveDate,
          totalHoldSeconds: updatedStats.totalHoldSeconds ?? 0,
          unlockedAchievements: updatedStats.unlockedAchievements ?? [],
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      await batch.commit();
    } catch (err) {
      console.warn('Cloud session sync diagnostic:', buildFirestoreErrorInfo(err, OperationType.WRITE, `users/${this.currentUid}/sessions`));
    }
  }

  public async syncSettings(settings: AppSettings): Promise<void> {
    if (!this.currentUid) return;
    try {
      const ref = doc(db, 'users', this.currentUid, 'settings', 'current');
      await setDoc(ref, { ...settings, updatedAt: serverTimestamp() }, { merge: true });
    } catch (err) {
      console.warn('Cloud settings sync diagnostic:', buildFirestoreErrorInfo(err, OperationType.WRITE, `users/${this.currentUid}/settings`));
    }
  }

  public async syncLungProfile(profile: LungProfile): Promise<void> {
    if (!this.currentUid) return;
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
      console.warn('Cloud lung profile sync diagnostic:', buildFirestoreErrorInfo(err, OperationType.WRITE, `users/${this.currentUid}/profile`));
    }
  }

  public async syncBreathHoldRecord(record: BreathHoldRecord): Promise<void> {
    if (!this.currentUid) return;
    try {
      const ref = doc(db, 'users', this.currentUid, 'breath_hold_tests', record.id);
      await setDoc(ref, record, { merge: true });
    } catch (err) {
      console.warn('Cloud breath-hold sync diagnostic:', buildFirestoreErrorInfo(err, OperationType.WRITE, `users/${this.currentUid}/breath_hold_tests`));
    }
  }

  public async deleteBreathHoldRecordFromCloud(id: string): Promise<void> {
    if (!this.currentUid) return;
    try {
      await deleteDoc(doc(db, 'users', this.currentUid, 'breath_hold_tests', id));
    } catch (err) {
      console.warn('Cloud breath-hold delete diagnostic:', buildFirestoreErrorInfo(err, OperationType.DELETE, `users/${this.currentUid}/breath_hold_tests/${id}`));
    }
  }

  public async syncCustomTechnique(technique: Technique): Promise<void> {
    if (!this.currentUid) return;
    try {
      const ref = doc(db, 'users', this.currentUid, 'custom_techniques', technique.id);
      await setDoc(ref, { ...technique, isCustom: true, updatedAt: serverTimestamp() });
    } catch (err) {
      console.warn('Cloud custom technique sync diagnostic:', buildFirestoreErrorInfo(err, OperationType.WRITE, `users/${this.currentUid}/custom_techniques`));
    }
  }

  public async deleteCustomTechnique(id: string): Promise<void> {
    if (!this.currentUid) return;
    try {
      const ref = doc(db, 'users', this.currentUid, 'custom_techniques', id);
      await deleteDoc(ref);
    } catch (err) {
      console.warn('Cloud custom technique delete diagnostic:', buildFirestoreErrorInfo(err, OperationType.DELETE, `users/${this.currentUid}/custom_techniques/${id}`));
    }
  }
}

export const cloudSync = CloudSyncService.getInstance();
