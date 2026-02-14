import { Preferences } from '@capacitor/preferences';
import { RemoteDbConfig } from './SyncTypes';

const CONFIG_KEY = 'autobeauty_sync_config';

export class SyncConfigService {
  static async saveConfig(config: RemoteDbConfig): Promise<void> {
    await Preferences.set({
      key: CONFIG_KEY,
      value: JSON.stringify(config),
    });
  }

  static async getConfig(): Promise<RemoteDbConfig | null> {
    const { value } = await Preferences.get({ key: CONFIG_KEY });
    if (!value) return null;
    try {
      return JSON.parse(value) as RemoteDbConfig;
    } catch {
      return null;
    }
  }

  static async clearConfig(): Promise<void> {
    await Preferences.remove({ key: CONFIG_KEY });
  }
}
