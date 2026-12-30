import Papa from 'papaparse';
import { Maintenance } from '../../types/MaintenanceType';
import { getUUIDKey, isMoreRecentOrEqual } from '../../utils/business';
import { ManualKmData, parseMaintenance, parseManualKm } from '../../utils/maintenanceRecord';
import { readManualKm } from '../database/manualKm';
import type { PouchDbService } from '../database/pouchDbService';
import { MANUAL_KM_ROW_TYPE } from './csvParser';

const REQUIRED_COLUMNS = ['data', 'km', 'tipo', 'costo'];
const SHOWN_ERRORS = 3;

/** The import stopped. The message is Italian text for the user. */
export class CsvImportError extends Error {}

interface BulkDb {
  bulkDocs(docs: object[]): Promise<object[]>;
}

export interface CsvContent {
  maintenances: Maintenance[];
  /** Null when the file has no Manual km row, like the files of older versions. */
  manualKm: ManualKmData | null;
}

// The column names never contain a delimiter, so the first line tells which one the file uses.
const findDelimiter = (text: string) => ['|', ';', '\t'].find((delimiter) => text.split('\n', 1)[0].includes(delimiter)) ?? ',';

const isBlank = (value: unknown) => value === undefined || String(value).trim() === '';

const describeErrors = (errors: string[]) => {
  const others = errors.length - SHOWN_ERRORS;
  const lines = ['Nessuna riga importata.', ...errors.slice(0, SHOWN_ERRORS)];
  if (others > 0) lines.push(others === 1 ? 'Un altro errore.' : `Altri ${others} errori.`);
  return lines.join('\n');
};

/** Reads the CSV text into checked Maintenances and Manual km. One wrong row refuses the whole file. */
export const readMaintenances = (text: string): CsvContent => {
  const { data, errors: parserErrors, meta } = Papa.parse<Record<string, string | string[]>>(text, { header: true, delimiter: findDelimiter(text) });

  const missing = REQUIRED_COLUMNS.filter((column) => !meta.fields?.includes(column));
  if (missing.length > 0) throw new CsvImportError(`Nessuna riga importata.\nColonne mancanti: ${missing.join(', ')}.`);

  const quoteError = parserErrors.find((error) => error.type === 'Quotes');
  // Unlike the data rows below, the parser counts the header in the row of a quote error.
  if (quoteError) throw new CsvImportError(describeErrors([`Riga ${(quoteError.row ?? 0) + 1}: virgolette non valide.`]));

  const maintenances: Maintenance[] = [];
  const errors: string[] = [];
  let manualKm: ManualKmData | null = null;
  let manualKmRow: string | undefined;

  data.forEach((row, index) => {
    // Blank rows are kept until here, so the numbers match the rows of a spreadsheet: row 1 is the header.
    if (Object.values(row).flat().every(isBlank)) return;
    const name = `Riga ${index + 2}`;

    const extra = row.__parsed_extra as string[] | undefined;
    if (extra && !extra.every(isBlank)) {
      errors.push(`${name}: troppe colonne.`);
      return;
    }

    const cell = (column: string) => (row[column] as string | undefined) ?? '';

    if (cell('tipo').trim().toLowerCase() === MANUAL_KM_ROW_TYPE.toLowerCase()) {
      if (manualKmRow) {
        errors.push(`${name}: il KM manuale è già alla ${manualKmRow}.`);
        return;
      }
      manualKmRow = name.toLowerCase();
      const km = parseManualKm({ data: cell('data'), km: cell('km') });
      if (km.ok) manualKm = km.value;
      else errors.push(...Object.values(km.errors).map((message) => `${name}: ${message}.`));
      return;
    }

    const result = parseMaintenance({
      data: cell('data'),
      km: cell('km'),
      costo: isBlank(row.costo) ? '0' : cell('costo'), // old histories often have no cost: 0 means unknown
      tipo: cell('tipo'),
      note: cell('note'),
    });

    if (result.ok) maintenances.push({ _id: getUUIDKey(), ...result.value });
    else errors.push(...Object.values(result.errors).map((message) => `${name}: ${message}.`));
  });

  if (errors.length > 0) throw new CsvImportError(describeErrors(errors));
  if (maintenances.length === 0 && !manualKm) throw new CsvImportError('Il file non contiene manutenzioni né KM manuale.');
  return { maintenances, manualKm };
};

/** Adds every Maintenance to the history and keeps the most recent Manual km, or changes nothing. */
export const importMaintenances = async ({ maintenances, manualKm }: CsvContent, db: BulkDb, kmDb: Pick<PouchDbService, 'get' | 'put'>): Promise<void> => {
  // bulkDocs reports per-document failures in its result instead of throwing.
  const results = await db.bulkDocs(maintenances);
  let failure = results.some((result) => 'error' in result) ? 'il database ha rifiutato alcune righe' : undefined;

  // Written last: a single document is saved or not, so only the Maintenances may need to be removed.
  if (!failure && manualKm) {
    try {
      const current = await readManualKm(kmDb);
      // An old file must not bring the car's km back.
      const keepsCurrent = current?.km && isMoreRecentOrEqual(current.data, manualKm.data);
      if (!keepsCurrent) await kmDb.put({ _id: 'manual-km', ...(current?._rev && { _rev: current._rev }), ...manualKm });
    } catch (error) {
      console.error('Manual km not imported:', error);
      failure = 'il KM manuale non è stato salvato';
    }
  }
  if (!failure) return;

  const saved = results.filter((result): result is { id: string; rev: string } => !('error' in result));
  const removed = await db.bulkDocs(saved.map(({ id, rev }) => ({ _id: id, _rev: rev, _deleted: true }))).catch(() => null);
  if (!removed || removed.some((result) => 'error' in result)) {
    throw new CsvImportError('Alcune righe potrebbero essere state salvate: controlla la Lista.');
  }
  throw new CsvImportError(`Nessuna riga importata: ${failure}.`);
};
