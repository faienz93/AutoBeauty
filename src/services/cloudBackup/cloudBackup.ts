import { DueDate } from '../../types/DueDateType';
import { Kilometers } from '../../types/KilometersType';
import { Maintenance } from '../../types/MaintenanceType';
import { Note } from '../../types/NoteType';
import { readDueDates } from '../database/dueDates';
import { readNotes } from '../database/notes';
import type { PouchDbService } from '../database/pouchDbService';
import { getMaintenanceKey } from '../../utils/business';
import { restoreFromCloud, RollbackError } from './restoreFromCloud';
import { BackupRecords, BackupSummary, buildBackup, parseBackup, summarizeBackup } from './backupFile';
import { DriveAccess } from './driveAccess';
import { createFile, deleteFile, listFiles, readAccount, readFile, replaceFile } from './driveFiles';
import { CloudBackupError } from './errors';

const CONNECTION_KEY = 'cloud_backup';

export type PhoneDb = Pick<PouchDbService, 'get' | 'allDocs' | 'bulkDocs' | 'deleteDatabase'>;

/** What the phone remembers between two backup actions. It never holds an access token. */
export interface Connection {
  connected: boolean;
  account?: string;
  lastSavedAt?: string;
}

export interface ExistingBackup extends BackupSummary {
  id: string;
  savedAt: string;
  modifiedTime: string;
}

/** A checked backup, and what it would replace on the phone. */
export interface RestorePlan {
  existing: ExistingBackup;
  content: BackupRecords;
  phone: { maintenances: number; manualKm: number; notes: number; dueDates: number };
}

/** How many records a save or a restore wrote. */
export interface WrittenRecords {
  maintenances: number;
  /** Missing when a restored backup is older than the Notes. */
  notes?: number;
  /** Missing when a restored backup is older than the due dates. */
  dueDates?: number;
}

/** The backup files that a deletion would remove. */
export interface DeletionPlan {
  ids: string[];
  lastModifiedAt: string;
}

const readConnection = (): Connection => {
  try {
    return { connected: false, ...JSON.parse(localStorage.getItem(CONNECTION_KEY) ?? '{}') };
  } catch {
    return { connected: false };
  }
};

/** The backup of the phone's data in the user's own Google Drive. Nothing is sent before one of its functions is called. */
export const createCloudBackup = (access: DriveAccess, maintenanceDb: PhoneDb, kmDb: PhoneDb, notesDb: PhoneDb, dueDatesDb: PhoneDb) => {
  let token: string | undefined;

  const remember = (changes: Partial<Connection>) => localStorage.setItem(CONNECTION_KEY, JSON.stringify({ ...readConnection(), ...changes }));

  const getToken = async (rejectedToken?: string): Promise<string> => {
    if (token && token !== rejectedToken) return token;
    token = undefined;

    const { connected, account, lastSavedAt } = readConnection();
    const newToken = await access.getAccessToken({ chooseAccount: !connected, account, rejectedToken });
    remember({ connected: true });
    // The email may be missing: the backup works without it.
    const newAccount = await readAccount(newToken);
    const sameAccount = connected && (!newAccount || newAccount === account);
    remember({ account: newAccount ?? account, lastSavedAt: sameAccount ? lastSavedAt : undefined });
    token = newToken;
    // What the user confirmed was about the other account.
    if (rejectedToken && account && newAccount && newAccount !== account) {
      throw new CloudBackupError("L'account Google è cambiato: nessuna modifica fatta. Riprova.");
    }
    return newToken;
  };

  const readPhone = async (): Promise<{ maintenances: Maintenance[]; km: Kilometers | null; notes: Note[]; dueDates: DueDate[] }> => {
    const { rows } = await maintenanceDb.allDocs<Maintenance>({ include_docs: true });
    const maintenances = rows.filter((row) => row.id.startsWith(getMaintenanceKey()) && row.doc).map((row) => row.doc!);
    const km = await kmDb.get<Kilometers>('manual-km').catch((error) => {
      if (error?.status === 404) return null;
      throw error;
    });
    return { maintenances, km, notes: await readNotes(notesDb), dueDates: await readDueDates(dueDatesDb) };
  };

  const buildFromPhone = async () => {
    const { maintenances, km, notes, dueDates } = await readPhone();
    return buildBackup(maintenances, km, notes, dueDates);
  };

  const findLatest = async (): Promise<{ existing: ExistingBackup; text: string } | null> => {
    const [file] = await listFiles(getToken);
    if (!file) {
      remember({ lastSavedAt: undefined });
      return null;
    }
    const text = await readFile(getToken, file.id);
    const summary = summarizeBackup(text);
    const existing = { ...summary, id: file.id, modifiedTime: file.modifiedTime, savedAt: summary.savedAt ?? file.modifiedTime };
    remember({ lastSavedAt: existing.savedAt });
    return { existing, text };
  };

  return {
    readConnection,

    /** Checks the phone's data, then returns the backup that a save would replace, or null. */
    async prepareSave(): Promise<ExistingBackup | null> {
      await buildFromPhone();
      return (await findLatest())?.existing ?? null;
    },

    /** Saves the phone's data in place of `replaced`, or in a new file. Returns how many records it saved. */
    async save(replaced: ExistingBackup | null): Promise<WrittenRecords> {
      const backup = await buildFromPhone();
      const content = JSON.stringify(backup, null, 2);
      if (replaced) {
        // Another phone may have saved while the user was reading the confirmation.
        const [latest] = await listFiles(getToken);
        if (latest?.id !== replaced.id || latest.modifiedTime !== replaced.modifiedTime) {
          throw new CloudBackupError('Il backup nel tuo Google Drive è appena cambiato: non è stato sostituito. Riprova.');
        }
        await replaceFile(getToken, replaced.id, content);
      } else {
        await createFile(getToken, content);
      }
      remember({ lastSavedAt: backup.savedAt });
      return { maintenances: backup.maintenances.length, notes: backup.notes?.length, dueDates: backup.dueDates?.length };
    },

    /** Reads and checks the backup without changing the phone. */
    async prepareRestore(): Promise<RestorePlan> {
      const latest = await findLatest();
      if (!latest) throw new CloudBackupError('Nessun backup nel tuo Google Drive: i dati del telefono non sono cambiati.');
      const content = parseBackup(latest.text);
      const { maintenances, km, notes, dueDates } = await readPhone();
      return {
        existing: latest.existing,
        content,
        phone: { maintenances: maintenances.length, manualKm: km?.km ?? 0, notes: notes.length, dueDates: dueDates.length },
      };
    },

    /** Replaces the phone's data with the backup. Returns how many records it restored. */
    async restore({ content }: RestorePlan): Promise<WrittenRecords> {
      const { maintenances, manualKm, notes, dueDates } = content;
      try {
        await restoreFromCloud(
          { maintenances, km: manualKm && { _id: 'manual-km', ...manualKm }, notes, dueDates },
          await readPhone(),
          maintenanceDb,
          kmDb,
          notesDb,
          dueDatesDb,
        );
      } catch (error) {
        console.error('Restore failed:', error);
        throw new CloudBackupError(
          error instanceof RollbackError
            ? 'Ripristino interrotto: i dati del telefono potrebbero essere incompleti. Riprova il ripristino.'
            : 'Ripristino non riuscito: i dati del telefono non sono cambiati.',
        );
      }
      return { maintenances: maintenances.length, notes: notes?.length, dueDates: dueDates?.length };
    },

    /** Finds the backup without reading it, so a damaged or newer file can be deleted too. */
    async prepareDelete(): Promise<DeletionPlan> {
      const files = await listFiles(getToken);
      if (files.length === 0) {
        remember({ lastSavedAt: undefined });
        throw new CloudBackupError('Nessun backup nel tuo Google Drive.');
      }
      return { ids: files.map(({ id }) => id), lastModifiedAt: files[0].modifiedTime };
    },

    /** Permanently deletes from Drive the files the user confirmed. The phone's data stays. */
    async deleteFiles({ ids }: DeletionPlan): Promise<void> {
      for (const id of ids) await deleteFile(getToken, id);
      remember({ lastSavedAt: undefined });
    },

    /**
     * Forgets the account: the next action shows Google's account list again. The permission is not revoked at Google,
     * because after a revocation the app may no longer find the files it created.
     */
    disconnect() {
      token = undefined;
      localStorage.removeItem(CONNECTION_KEY);
    },
  };
};
