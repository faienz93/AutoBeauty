import { registerPlugin } from '@capacitor/core';
import { DriveAccess, TokenRequest } from './driveAccess';
import { CancelledError, CloudBackupError } from './errors';

interface DriveAuthPlugin {
  authorize(request: TokenRequest): Promise<{ accessToken: string }>;
}

// Implemented in android/app/src/main/java/auto/beauty/app/DriveAuthPlugin.java
const DriveAuth = registerPlugin<DriveAuthPlugin>('DriveAuth');

const messages: Record<string, string> = {
  OFFLINE: 'Connessione assente. Controlla la rete e riprova.',
  DENIED: 'Per il backup serve il permesso di salvare file nel tuo Google Drive.',
};

export const androidDriveAccess: DriveAccess = {
  async getAccessToken(request) {
    try {
      return (await DriveAuth.authorize(request)).accessToken;
    } catch (error) {
      const code = (error as { code?: string }).code ?? '';
      if (code === 'CANCELLED') throw new CancelledError();
      console.error('Drive access failed:', error);
      throw new CloudBackupError(messages[code] ?? 'Accesso a Google non riuscito. Riprova.');
    }
  },
};
