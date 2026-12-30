import { DueDate, DueDateType, dueDateTypes } from '../types/DueDateType';
import { Parsed } from './maintenanceRecord';

/** What the user chose, before any check. */
export interface DueDateInput {
  tipo: string;
  scadenza: string;
}

export type DueDateData = Pick<DueDate, 'tipo' | 'scadenza'>;

/** The identifier depends only on the type, so there can never be two due dates of the same type. */
export const getDueDateId = (type: DueDateType) => `due-${type.toLowerCase()}`;

export const findDueDateType = (id: string) => dueDateTypes.find((type) => getDueDateId(type) === id);

/** Writes the local day as `YYYY-MM-DD`. */
export const toDay = (date: Date) =>
  [String(date.getFullYear()).padStart(4, '0'), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');

/** Reads `YYYY-MM-DD` as a local day. `new Date(text)` would read it as UTC. */
export const fromDay = (day: string) => {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, month - 1, date);
};

const isDay = (text: string) => /^\d{4}-\d{2}-\d{2}$/.test(text) && toDay(fromDay(text)) === text;

/** Checks a due date. The form and the cloud backup both go through here. */
export const parseDueDate = ({ tipo, scadenza }: DueDateInput): Parsed<DueDateInput, DueDateData> => {
  const type = dueDateTypes.find((known) => known === tipo);
  const dateError = !scadenza ? 'La data è obbligatoria' : !isDay(scadenza) ? 'La data non è valida' : undefined;

  if (type && !dateError) return { ok: true, value: { tipo: type, scadenza } };
  return { ok: false, errors: { ...(!type && { tipo: `Il tipo deve essere ${dueDateTypes.join(' o ')}` }), ...(dateError && { scadenza: dateError }) } };
};
