import { doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';
import { FirebaseService } from '../firebase/FirebaseService';
import {
  AppCustomTexts,
  AppBranding,
  TelegramSettings,
  DEFAULT_APP_TEXTS,
  DEFAULT_APP_BRANDING,
  DEFAULT_TELEGRAM_SETTINGS,
} from '../types';
import { sanitizeForFirestore } from '../firebase/utils';

export class SettingsService {
  private static COLLECTION = 'settings';
  private static DOC_TEXTS = 'app_texts';
  private static DOC_BRANDING = 'app_branding';
  private static DOC_TELEGRAM = 'telegram_settings';

  private static getDb() {
    const firebase = FirebaseService.getInstance();
    let db = firebase.getDb();
    if (!db) {
      db = firebase.initSync();
    }
    if (!db) {
      throw new Error('فشل الاتصال بقاعدة بيانات Firebase (SettingsService)');
    }
    return db;
  }

  // App Texts
  public static subscribeAppTexts(onUpdate: (texts: AppCustomTexts) => void): () => void {
    const db = this.getDb();
    if (!db) return () => {};

    const docRef = doc(db, this.COLLECTION, this.DOC_TEXTS);
    return onSnapshot(
      docRef,
      async (snap) => {
        if (!snap.exists()) {
          await this.saveAppTexts(DEFAULT_APP_TEXTS);
          return;
        }
        onUpdate({ ...DEFAULT_APP_TEXTS, ...(snap.data() as AppCustomTexts) });
      },
      (error) => {
        console.error('[SettingsService] AppTexts listener error:', error);
      }
    );
  }

  public static async getAppTexts(): Promise<AppCustomTexts> {
    const db = this.getDb();
    if (!db) return DEFAULT_APP_TEXTS;

    try {
      const docRef = doc(db, this.COLLECTION, this.DOC_TEXTS);
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        return { ...DEFAULT_APP_TEXTS, ...(snap.data() as AppCustomTexts) };
      }
      await this.saveAppTexts(DEFAULT_APP_TEXTS);
      return DEFAULT_APP_TEXTS;
    } catch (e) {
      console.error('[SettingsService] getAppTexts error:', e);
      return DEFAULT_APP_TEXTS;
    }
  }

  public static async saveAppTexts(texts: AppCustomTexts): Promise<void> {
    const db = this.getDb();
    if (!db) return;

    try {
      const docRef = doc(db, this.COLLECTION, this.DOC_TEXTS);
      await setDoc(docRef, sanitizeForFirestore(texts), { merge: true });
    } catch (e) {
      console.error('[SettingsService] saveAppTexts error:', e);
      throw e;
    }
  }

  // Branding Settings
  public static subscribeAppBranding(onUpdate: (branding: AppBranding) => void): () => void {
    const db = this.getDb();
    if (!db) return () => {};

    const docRef = doc(db, this.COLLECTION, this.DOC_BRANDING);
    return onSnapshot(
      docRef,
      async (snap) => {
        if (!snap.exists()) {
          await this.saveAppBranding(DEFAULT_APP_BRANDING);
          return;
        }
        onUpdate({ ...DEFAULT_APP_BRANDING, ...(snap.data() as AppBranding) });
      },
      (error) => {
        console.error('[SettingsService] AppBranding listener error:', error);
      }
    );
  }

  public static async getAppBranding(): Promise<AppBranding> {
    const db = this.getDb();
    if (!db) return DEFAULT_APP_BRANDING;

    try {
      const docRef = doc(db, this.COLLECTION, this.DOC_BRANDING);
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        return { ...DEFAULT_APP_BRANDING, ...(snap.data() as AppBranding) };
      }
      await this.saveAppBranding(DEFAULT_APP_BRANDING);
      return DEFAULT_APP_BRANDING;
    } catch (e) {
      console.error('[SettingsService] getAppBranding error:', e);
      return DEFAULT_APP_BRANDING;
    }
  }

  public static async saveAppBranding(branding: AppBranding): Promise<void> {
    const db = this.getDb();
    if (!db) return;

    try {
      const docRef = doc(db, this.COLLECTION, this.DOC_BRANDING);
      await setDoc(docRef, sanitizeForFirestore(branding), { merge: true });
    } catch (e) {
      console.error('[SettingsService] saveAppBranding error:', e);
      throw e;
    }
  }

  // Telegram Settings
  public static subscribeTelegramSettings(
    onUpdate: (settings: TelegramSettings) => void
  ): () => void {
    const db = this.getDb();
    if (!db) return () => {};

    const docRef = doc(db, this.COLLECTION, this.DOC_TELEGRAM);
    return onSnapshot(
      docRef,
      async (snap) => {
        if (!snap.exists()) {
          await this.saveTelegramSettings(DEFAULT_TELEGRAM_SETTINGS);
          return;
        }
        onUpdate({ ...DEFAULT_TELEGRAM_SETTINGS, ...(snap.data() as TelegramSettings) });
      },
      (error) => {
        console.error('[SettingsService] TelegramSettings listener error:', error);
      }
    );
  }

  public static async getTelegramSettings(): Promise<TelegramSettings> {
    const db = this.getDb();
    if (!db) return DEFAULT_TELEGRAM_SETTINGS;

    try {
      const docRef = doc(db, this.COLLECTION, this.DOC_TELEGRAM);
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        return { ...DEFAULT_TELEGRAM_SETTINGS, ...(snap.data() as TelegramSettings) };
      }
      await this.saveTelegramSettings(DEFAULT_TELEGRAM_SETTINGS);
      return DEFAULT_TELEGRAM_SETTINGS;
    } catch (e) {
      console.error('[SettingsService] getTelegramSettings error:', e);
      return DEFAULT_TELEGRAM_SETTINGS;
    }
  }

  public static async saveTelegramSettings(settings: TelegramSettings): Promise<void> {
    const db = this.getDb();
    if (!db) return;

    try {
      const docRef = doc(db, this.COLLECTION, this.DOC_TELEGRAM);
      await setDoc(docRef, sanitizeForFirestore(settings), { merge: true });
    } catch (e) {
      console.error('[SettingsService] saveTelegramSettings error:', e);
      throw e;
    }
  }
}
