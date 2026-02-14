import { PouchDbService } from '../database/pouchDbService';
import { SyncConfigService } from './SyncConfigService';
import { RemoteDbConfig, SyncResult } from './SyncTypes';

export class SyncService {
  private static buildRemoteUrl(config: RemoteDbConfig, dbName: string): string {
    const url = new URL(config.remoteUrl);
    url.username = config.username;
    url.password = config.password;
    url.pathname = url.pathname.replace(/\/$/, '') + '/' + dbName;
    return url.toString();
  }

  private static async syncDatabase(
    db: PouchDbService,
    config: RemoteDbConfig,
    remoteDbName: string,
  ): Promise<SyncResult> {
    const remoteUrl = this.buildRemoteUrl(config, remoteDbName);
    try {
      const result = await db.syncWith(remoteUrl);
      return {
        status: 'success',
        message: 'Sync completata',
        docsWritten: result.push?.docs_written ?? 0,
        docsRead: result.pull?.docs_read ?? 0,
        timestamp: new Date().toISOString(),
      };
    } catch (error: unknown) {
      const err = error as { status?: number; message?: string };
      if (err?.status === 401 || err?.status === 403) {
        return { status: 'error', message: 'Autenticazione fallita. Controlla le credenziali.' };
      }
      if (err?.message?.includes('Failed to fetch') || err?.message?.includes('NetworkError')) {
        return { status: 'offline', message: 'Impossibile connettersi al server.' };
      }
      return { status: 'error', message: `Errore sync: ${err?.message || error}` };
    }
  }

  static async syncAll(
    maintenanceDb: PouchDbService,
    kilometersDb: PouchDbService,
    maintenanceRemoteName: string,
    kmRemoteName: string,
  ): Promise<{ maintenance: SyncResult; kilometers: SyncResult }> {
    const config = await SyncConfigService.getConfig();
    if (!config || !config.enabled) {
      return {
        maintenance: { status: 'idle', message: 'Sync non configurata' },
        kilometers: { status: 'idle', message: 'Sync non configurata' },
      };
    }

    const [maintenance, kilometers] = await Promise.allSettled([
      this.syncDatabase(maintenanceDb, config, maintenanceRemoteName),
      this.syncDatabase(kilometersDb, config, kmRemoteName),
    ]);

    return {
      maintenance:
        maintenance.status === 'fulfilled'
          ? maintenance.value
          : { status: 'error', message: 'Sync manutenzioni fallita' },
      kilometers:
        kilometers.status === 'fulfilled'
          ? kilometers.value
          : { status: 'error', message: 'Sync chilometri fallita' },
    };
  }
}
