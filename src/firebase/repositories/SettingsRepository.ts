import { ISettingsRepository } from './interfaces';
import { AppCustomTexts, AppBranding, TelegramSettings } from '../../types';
import { SettingsService } from '../../services/SettingsService';

export class SettingsRepository implements ISettingsRepository {
  async getAppTexts(): Promise<AppCustomTexts> {
    return SettingsService.getAppTexts();
  }

  async saveAppTexts(texts: AppCustomTexts): Promise<void> {
    await SettingsService.saveAppTexts(texts);
  }

  async getAppBranding(): Promise<AppBranding> {
    return SettingsService.getAppBranding();
  }

  async saveAppBranding(branding: AppBranding): Promise<void> {
    await SettingsService.saveAppBranding(branding);
  }

  async getTelegramSettings(): Promise<TelegramSettings> {
    return SettingsService.getTelegramSettings();
  }

  async saveTelegramSettings(settings: TelegramSettings): Promise<void> {
    await SettingsService.saveTelegramSettings(settings);
  }
}
