import { PouchDbType } from './PouchDbType';

export const dueDateTypes = ['Bollo', 'Assicurazione'] as const;

export type DueDateType = (typeof dueDateTypes)[number];

export interface DueDate extends PouchDbType {
  tipo: DueDateType;
  /** The day as `YYYY-MM-DD`, without a time. */
  scadenza: string;
}
