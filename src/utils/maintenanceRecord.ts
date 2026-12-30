import { Kilometers } from '../types/KilometersType';
import { Maintenance, maintenanceTypes } from '../types/MaintenanceType';
import { getDateToString, italianMonths } from './dateUtils';

/** What the user wrote, before any check. */
export interface MaintenanceInput {
  data: string;
  km: string;
  costo: string;
  tipo: string;
  note: string;
}

export type ManualKmInput = Pick<MaintenanceInput, 'data' | 'km'>;

/** The checked record, or one Italian message for each wrong field. */
export type Parsed<Input, Output> = { ok: true; value: Output } | { ok: false; errors: Partial<Record<keyof Input, string>> };

export type MaintenanceData = Required<Omit<Maintenance, '_id' | '_rev'>>;
export type ManualKmData = Omit<Kilometers, '_id' | '_rev'>;

const MAX_AMOUNT = 999999;
const MAX_NOTE_LENGTH = 100;

/**
 * Reads a number the way Italians write it: a comma is always the decimal mark,
 * and a dot means thousands only when exactly three digits follow it.
 * Returns undefined when the text is not a number or has more than two decimals.
 *
 * @example
 * parseItalianNumber('1.500'); // 1500
 * parseItalianNumber('1.234,56'); // 1234.56
 * parseItalianNumber('45.50'); // 45.5
 */
export const parseItalianNumber = (text: string): number | undefined => {
  const value = text.trim();
  if (/^0*[1-9]\d{0,2}(\.\d{3})+(,\d{1,2})?$/.test(value)) return Number(value.replace(/\./g, '').replace(',', '.'));
  if (/^\d+([.,]\d{1,2})?$/.test(value)) return Number(value.replace(',', '.'));
  return undefined;
};

/** Writes a saved number as text that `parseItalianNumber` reads back unchanged. */
export const numberToInput = (value?: number): string => String(value ?? '').replace('.', ',');

/** Shows how the km typed in a field were understood. */
export const kmHelperText = (text: string): string | undefined => {
  const km = parseItalianNumber(text);
  return km ? `${km.toLocaleString('it-IT', { useGrouping: true })} km` : undefined;
};

/** Reads "10 mag 2025", "10/05/25", "10/05/2025" or "2025-05-10". Returns undefined when the day does not exist. */
const parseDate = (text: string): Date | undefined => {
  const value = text.trim().toLowerCase();
  let day: number, month: number, year: number;
  let match: RegExpMatchArray | null;

  if ((match = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4}|\d{2})$/))) {
    [day, month, year] = [Number(match[1]), Number(match[2]) - 1, Number(match[3])];
    if (match[3].length === 2) year += 2000;
  } else if ((match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/))) {
    [day, month, year] = [Number(match[3]), Number(match[2]) - 1, Number(match[1])];
  } else if ((match = value.match(/^(\d{1,2}) ([a-z]{3}) (\d{4})$/))) {
    [day, month, year] = [Number(match[1]), italianMonths[match[2]] ?? -1, Number(match[3])];
  } else {
    return undefined;
  }

  // Date turns 45/13/2025 into a later day instead of failing.
  const date = new Date(year, month, day);
  const exists = date.getFullYear() === year && date.getMonth() === month && date.getDate() === day;
  return exists ? date : undefined;
};

const checkDate = (text: string): { value: string } | { error: string } => {
  if (!text.trim()) return { error: 'La data è obbligatoria' };
  const date = parseDate(text);
  if (!date) return { error: 'La data non è valida' };
  if (date > new Date()) return { error: 'La data non può essere nel futuro' };
  return { value: getDateToString(date) };
};

const checkKm = (text: string): { value: number } | { error: string } => {
  if (!text.trim()) return { error: 'Il campo KM è obbligatorio' };
  const km = parseItalianNumber(text);
  if (km === undefined) return { error: 'I KM devono essere un numero con al massimo due decimali' };
  if (km < 1) return { error: 'I KM devono essere almeno 1' };
  if (km > MAX_AMOUNT) return { error: 'I KM non possono superare 999.999' };
  return { value: km };
};

const checkCost = (text: string): { value: number } | { error: string } => {
  if (!text.trim()) return { error: 'Scrivi il costo, o 0 se non lo sai' };
  const cost = parseItalianNumber(text);
  if (cost === undefined) return { error: 'Il costo deve essere un numero con al massimo due decimali' };
  if (cost > MAX_AMOUNT) return { error: 'Il costo non può superare €999.999' };
  return { value: cost };
};

const checkType = (text: string): { value: MaintenanceData['tipo'] } | { error: string } => {
  const type = maintenanceTypes.find((known) => known.toLowerCase() === text.toLowerCase());
  return type ? { value: type } : { error: `Il tipo deve essere ${maintenanceTypes.join(', ')}` };
};

const checkNote = (text: string): { value: string } | { error: string } =>
  text.length > MAX_NOTE_LENGTH ? { error: `Le note non possono superare i ${MAX_NOTE_LENGTH} caratteri` } : { value: text };

/** Checks a Maintenance. The form, CSV import and cloud backup all go through here. */
export const parseMaintenance = (input: MaintenanceInput): Parsed<MaintenanceInput, MaintenanceData> => {
  const data = checkDate(input.data);
  const km = checkKm(input.km);
  const costo = checkCost(input.costo);
  const tipo = checkType(input.tipo);
  const note = checkNote(input.note);

  if ('value' in data && 'value' in km && 'value' in costo && 'value' in tipo && 'value' in note) {
    return { ok: true, value: { data: data.value, km: km.value, costo: costo.value, tipo: tipo.value, note: note.value } };
  }
  return {
    ok: false,
    errors: {
      ...('error' in data && { data: data.error }),
      ...('error' in km && { km: km.error }),
      ...('error' in costo && { costo: costo.error }),
      ...('error' in tipo && { tipo: tipo.error }),
      ...('error' in note && { note: note.error }),
    },
  };
};

/** Checks a Manual km with the same date and km rules as a Maintenance. */
export const parseManualKm = (input: ManualKmInput): Parsed<ManualKmInput, ManualKmData> => {
  const data = checkDate(input.data);
  const km = checkKm(input.km);

  if ('value' in data && 'value' in km) return { ok: true, value: { data: data.value, km: km.value } };
  return { ok: false, errors: { ...('error' in data && { data: data.error }), ...('error' in km && { km: km.error }) } };
};
