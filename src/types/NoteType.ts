import { PouchDbType } from './PouchDbType';

export interface Note extends PouchDbType {
  testo: string;
  /** When the user last changed the text, in ISO format: the order of the Notes needs the time too. */
  modificato: string;
}
