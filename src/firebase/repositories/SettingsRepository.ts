import { ISettingsRepository } from './interfaces';
import { AppCustomTexts, AppBranding, TelegramSettings } from '../../types';
import { RavaStore } from '../../lib/store';
import { OfflineQueueManager } from '../OfflineQueueManager';

export class SettingsRepository implements ISettingsRepository {
  async getAppTexts(): Promise<AppCustomTexts> {
    return RavaStore.getAppTexts();
  }

  async saveAppTexts(texts: AppCustomTexts): Promise<void> {
    RavaStore.saveAppTexts(texts);
    OfflineQueueManager.getInstance().enqueue('texts', 'UPSERT', 'app_texts', texts);
  }

  async getAppBranding(): Promise<AppBranding> {
    return RavaStore.getAppBranding();
  }

  async saveAppBranding(branding: AppBranding): Promise<void> {
    RavaStore.saveAppBranding(branding);
    OfflineQueueManager.getInstance().enqueue('branding', 'UPSERT', 'app_branding', branding);
  }

  async getTelegramSettings(): Promise<TelegramSettings> {
    return RavaStore.getTelegramSettings();
  }

  async saveTelegramSettings(settings: TelegramSettings): Promise<void> {
    RavaStore.saveTelegramSettings(settings);
    OfflineQueueManager.getInstance().enqueue('telegram', 'UPSERT', 'telegram_settings', settings);
  }
}
