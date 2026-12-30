import { Kilometers } from '../../types/KilometersType';
import { Maintenance } from '../../types/MaintenanceType';
import { getMaintenanceKey } from '../../utils/business';
import { ManualKmData, numberToInput, parseMaintenance, parseManualKm } from '../../utils/maintenanceRecord';
import { CloudBackupError, InvalidRecordsError } from './errors';

const FORMAT_VERSION = 1;
const SHOWN_ERRORS = 3;
const SHOWN_LENGTH = 40;

export interface BackupContent {
  formatVersion: number;
  savedAt: string;
  maintenances: Maintenance[];
  /** Null when the user never entered a Manual km. */
  manualKm: ManualKmData | null;
}

type Fields = Record<string, unknown>;

const isObject = (value: unknown): value is Fields => typeof value === 'object' && value !== null && !Array.isArray(value);

const isMissing = (value: unknown) => value === undefined || value === null;

// The shared rules read what a user types, so a saved value goes back to text. Anything of another type becomes invalid text.
const textOf = (value: unknown) => (typeof value === 'string' ? value : isMissing(value) ? '' : '?');
const numberOf = (value: unknown) => (typeof value === 'number' ? numberToInput(value) : isMissing(value) ? '' : '?');

const nameOf = (record: Fields, position: number) => {
  const parts = [record.tipo, record.data, typeof record.km === 'number' && `${record.km.toLocaleString('it-IT')} km`];
  const shown = parts.filter((part) => typeof part === 'string' && part).map((part) => String(part).slice(0, SHOWN_LENGTH));
  return shown.length > 0 ? shown.join(', ') : `Manutenzione n. ${position}`;
};

/** Checks the records with the rules of the forms. One wrong record refuses them all. */
const checkRecords = (records: unknown[], km: unknown, refusal: string): Pick<BackupContent, 'maintenances' | 'manualKm'> => {
  const maintenances: Maintenance[] = [];
  const errors: string[] = [];
  const ids = new Set<string>();

  records.forEach((record, index) => {
    const fields = isObject(record) ? record : {};
    const name = nameOf(fields, index + 1);
    const id = fields._id;

    // The app only reads documents with this prefix: any other would disappear from the history.
    if (typeof id !== 'string' || !id.startsWith(getMaintenanceKey())) errors.push(`${name}: identificativo non valido.`);
    else if (ids.has(id)) errors.push(`${name}: identificativo doppio.`);
    else ids.add(id);

    // The rule on notes only limits their length, so it accepts the text that replaces a wrong type.
    if (typeof (fields.note ?? '') !== 'string') errors.push(`${name}: Le note non sono un testo.`);

    const result = parseMaintenance({
      data: textOf(fields.data),
      km: numberOf(fields.km),
      costo: numberOf(fields.costo),
      tipo: textOf(fields.tipo),
      note: textOf(fields.note),
    });
    if (result.ok) maintenances.push({ _id: id as string, ...result.value });
    else errors.push(...Object.values(result.errors).map((message) => `${name}: ${message}.`));
  });

  let manualKm: ManualKmData | null = null;
  if (km !== null) {
    const fields = isObject(km) ? km : {};
    const result = parseManualKm({ data: textOf(fields.data), km: numberOf(fields.km) });
    if (result.ok) manualKm = result.value;
    else errors.push(...Object.values(result.errors).map((message) => `KM manuale: ${message}.`));
  }

  if (errors.length > 0) {
    const others = errors.length - SHOWN_ERRORS;
    const lines = [refusal, ...errors.slice(0, SHOWN_ERRORS)];
    if (others > 0) lines.push(others === 1 ? 'Un altro errore.' : `Altri ${others} errori.`);
    throw new InvalidRecordsError(lines.join('\n'));
  }
  return { maintenances, manualKm };
};

/** Turns the documents of the phone into the content of the backup file, without database revisions. */
export const buildBackup = (maintenances: Maintenance[], km: Kilometers | null): BackupContent => {
  // 0 is the default shown by the app, never a km the user entered.
  const enteredKm = km?.km ? km : null;
  if (maintenances.length === 0 && !enteredKm) {
    throw new CloudBackupError('Non ci sono dati da salvare: il backup non è stato modificato.');
  }
  return { formatVersion: FORMAT_VERSION, savedAt: new Date().toISOString(), ...checkRecords(maintenances, enteredKm, 'Backup non salvato.') };
};

/** Reads the file without checking its records. Returns null when it is not a backup. */
const readFile = (text: string): Fields | null => {
  let file: unknown;
  try {
    file = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isObject(file) || typeof file.formatVersion !== 'number') return null;
  if (file.formatVersion > FORMAT_VERSION) {
    throw new CloudBackupError("Il backup viene da una versione più recente di AutoBeauty. Aggiorna l'app e riprova.");
  }
  return file;
};

export interface BackupSummary {
  savedAt?: string;
  /** Missing when the file is damaged. */
  maintenances?: number;
}

export const summarizeBackup = (text: string): BackupSummary => {
  const file = readFile(text);
  const savedAt = file?.savedAt;
  return {
    savedAt: typeof savedAt === 'string' && !Number.isNaN(Date.parse(savedAt)) ? savedAt : undefined,
    maintenances: Array.isArray(file?.maintenances) ? file.maintenances.length : undefined,
  };
};

/** Reads a backup that will replace the phone's data. One wrong record refuses the whole file. */
export const parseBackup = (text: string): Pick<BackupContent, 'maintenances' | 'manualKm'> => {
  const file = readFile(text);
  if (!file || !Array.isArray(file.maintenances)) {
    throw new CloudBackupError('Il backup è danneggiato: i dati del telefono non sono cambiati.');
  }
  const content = checkRecords(file.maintenances, file.manualKm ?? null, 'Nessun dato ripristinato.');
  if (content.maintenances.length === 0 && !content.manualKm) {
    throw new CloudBackupError('Il backup è vuoto: i dati del telefono non sono cambiati.');
  }
  return content;
};
