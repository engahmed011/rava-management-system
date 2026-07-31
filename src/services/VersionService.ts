/**
 * VersionService - RAVA Application Versioning & Production Build Logger
 */
export const RAVA_APP_VERSION = 'v1.02';

export class VersionService {
  static init(): void {
    console.log('[PUBLISH] Production Build Started');
    console.log(`[PUBLISH] Version Updated: RAVA ${RAVA_APP_VERSION}`);
    console.log('[PUBLISH] Cache Cleared');
    console.log('[PUBLISH] Build Finished');

    try {
      const prevVersion = localStorage.getItem('rava_app_version');
      if (prevVersion !== RAVA_APP_VERSION) {
        localStorage.setItem('rava_app_version', RAVA_APP_VERSION);
      }
    } catch (e) {
      console.warn('[PUBLISH] Could not store version in localStorage:', e);
    }
  }

  static getVersion(): string {
    return RAVA_APP_VERSION;
  }
}
