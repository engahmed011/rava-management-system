import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  deleteDoc,
  onSnapshot,
} from 'firebase/firestore';
import { FirebaseService } from '../firebase/FirebaseService';
import { GameDevice, DeviceType } from '../types';
import { INITIAL_GAMES_PER_BRANCH } from '../lib/initialData';
import { sanitizeForFirestore } from '../firebase/utils';
import { compressImage, sanitizeDeviceImage } from '../lib/imageUtils';

export function normalizeDevice(dev: any): GameDevice {
  const isQuick =
    dev.deviceType === 'quick_game' ||
    dev.category === 'Quick Game' ||
    dev.category === 'Car' ||
    dev.category === 'Motor' ||
    (dev.id && (dev.id.toLowerCase().includes('car') || dev.id.toLowerCase().includes('motor')));

  const deviceType: DeviceType = isQuick ? 'quick_game' : 'timer';
  const category: 'Timer' | 'Quick Game' = deviceType === 'timer' ? 'Timer' : 'Quick Game';

  return {
    id: dev.id || `dev_${Date.now()}`,
    name: dev.name || 'Device',
    imageUrl: dev.imageUrl || '',
    deviceType,
    category,
    active: isQuick ? false : !!dev.active,
    isPaused: isQuick ? false : !!dev.isPaused,
    isStaffMode: !!dev.isStaffMode,
    staffReason: dev.staffReason || '',
    staffNotes: dev.staffNotes || '',
    count: typeof dev.count === 'number' ? dev.count : 0,
    time: typeof dev.time === 'number' ? dev.time : 600,
    initialMinutes: typeof dev.initialMinutes === 'number' ? dev.initialMinutes : 10,
    endTime: isQuick ? null : (dev.endTime || null),
    lastCountedMinute: dev.lastCountedMinute || 0,
    priceOverride: dev.priceOverride,
    lastQuickGameAt: dev.lastQuickGameAt,
  };
}

export class GameService {
  private static COLLECTION = 'games';

  private static getDb() {
    const firebase = FirebaseService.getInstance();
    if (!firebase.isReady()) {
      firebase.init();
    }
    return firebase.getDb();
  }

  /**
   * Subscribe to real-time changes across all branches' games
   */
  public static subscribeAllGames(
    onUpdate: (gamesMap: Record<string, GameDevice[]>) => void
  ): () => void {
    const db = this.getDb();
    if (!db) return () => {};

    const colRef = collection(db, this.COLLECTION);
    return onSnapshot(
      colRef,
      async (snapshot) => {
        if (snapshot.empty) {
          await this.seedInitialGames();
          return;
        }

        const gamesMap: Record<string, GameDevice[]> = {};
        snapshot.docs.forEach((docSnap) => {
          const data = docSnap.data();
          if (data && Array.isArray(data.devices)) {
            gamesMap[docSnap.id] = data.devices.map((d: any) => normalizeDevice(d));
          }
        });

        onUpdate(gamesMap);
      },
      (error) => {
        console.error('[GameService] Realtime listener error:', error);
      }
    );
  }

  /**
   * Get devices for a specific branch from Firestore
   */
  public static async getGamesForBranch(branchId: string): Promise<GameDevice[]> {
    const db = this.getDb();
    if (!db) return (INITIAL_GAMES_PER_BRANCH[branchId] || []).map(normalizeDevice);

    try {
      const docRef = doc(db, this.COLLECTION, branchId);
      const snap = await getDoc(docRef);
      if (snap.exists() && snap.data()?.devices) {
        return (snap.data().devices as any[]).map(normalizeDevice);
      }
      
      const defaults = (INITIAL_GAMES_PER_BRANCH[branchId] || INITIAL_GAMES_PER_BRANCH['branch_1'] || []).map(normalizeDevice);
      await this.saveGamesForBranch(branchId, defaults);
      return defaults;
    } catch (e) {
      console.error('[GameService] getGamesForBranch error:', e);
      return (INITIAL_GAMES_PER_BRANCH[branchId] || []).map(normalizeDevice);
    }
  }

  /**
   * Get map of all devices for all branches from Firestore
   */
  public static async getAllGamesMap(): Promise<Record<string, GameDevice[]>> {
    const db = this.getDb();
    if (!db) return INITIAL_GAMES_PER_BRANCH;

    try {
      const colRef = collection(db, this.COLLECTION);
      const snapshot = await getDocs(colRef);
      if (snapshot.empty) {
        await this.seedInitialGames();
        return INITIAL_GAMES_PER_BRANCH;
      }

      const map: Record<string, GameDevice[]> = {};
      snapshot.docs.forEach((docSnap) => {
        const data = docSnap.data();
        if (data && Array.isArray(data.devices)) {
          map[docSnap.id] = data.devices.map((d: any) => normalizeDevice(d));
        }
      });
      return map;
    } catch (e) {
      console.error('[GameService] getAllGamesMap error:', e);
      return INITIAL_GAMES_PER_BRANCH;
    }
  }

  /**
   * Save devices array for a specific branch directly to Firestore
   */
  public static async saveGamesForBranch(branchId: string, devices: GameDevice[]): Promise<void> {
    const db = this.getDb();
    if (!db) return;

    try {
      // Process devices and compress images to prevent Firestore 1MB document limit error
      const processedDevices = await Promise.all(
        devices.map(async (d) => {
          let cleanUrl = d.imageUrl || '';
          if (cleanUrl.startsWith('data:image/') && cleanUrl.length > 50000) {
            try {
              cleanUrl = await compressImage(cleanUrl, 280, 280, 0.6);
            } catch {
              cleanUrl = sanitizeDeviceImage(cleanUrl);
            }
          }
          return {
            ...d,
            imageUrl: cleanUrl,
          };
        })
      );

      const docRef = doc(db, this.COLLECTION, branchId);
      const cleanPayload = sanitizeForFirestore({
        branchId,
        devices: processedDevices,
        updatedAt: Date.now(),
      });
      await setDoc(docRef, cleanPayload, { merge: true });
    } catch (e) {
      console.error('[GameService] saveGamesForBranch error:', e);
      throw e;
    }
  }

  /**
   * Delete devices collection for a branch from Firestore
   */
  public static async deleteGamesForBranch(branchId: string): Promise<void> {
    const db = this.getDb();
    if (!db) return;

    try {
      const docRef = doc(db, this.COLLECTION, branchId);
      await deleteDoc(docRef);
    } catch (e) {
      console.error('[GameService] deleteGamesForBranch error:', e);
      throw e;
    }
  }

  /**
   * Seed initial games per branch into Firestore
   */
  private static async seedInitialGames(): Promise<void> {
    const db = this.getDb();
    if (!db) return;

    for (const [branchId, devices] of Object.entries(INITIAL_GAMES_PER_BRANCH)) {
      const docRef = doc(db, this.COLLECTION, branchId);
      await setDoc(docRef, sanitizeForFirestore({ branchId, devices, updatedAt: Date.now() }), { merge: true });
    }
  }
}
