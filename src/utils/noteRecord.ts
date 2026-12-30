import { v4 as uuidv4 } from 'uuid';
import { Note } from '../types/NoteType';
import { Parsed } from './maintenanceRecord';

export type NoteInput = Pick<Note, 'testo'>;

const MAX_NOTE_TEXT_LENGTH = 2000;

const NOTE_KEY = 'note-';

export const isNoteId = (id: string) => id.startsWith(NOTE_KEY);

export const getNewNoteId = () => NOTE_KEY + uuidv4();

const formatCount = (count: number) => count.toLocaleString('it-IT', { useGrouping: true });

/** Shows how much of the limit a text uses. */
export const noteLengthText = (text: string) => `${formatCount(text.length)}/${formatCount(MAX_NOTE_TEXT_LENGTH)} caratteri`;

/** Checks the text of a Note. The form and the cloud backup both go through here. */
export const parseNote = ({ testo }: NoteInput): Parsed<NoteInput, NoteInput> => {
  if (!testo.trim()) return { ok: false, errors: { testo: 'Scrivi il testo della nota' } };
  if (testo.length > MAX_NOTE_TEXT_LENGTH) {
    return { ok: false, errors: { testo: `La nota non può superare i ${formatCount(MAX_NOTE_TEXT_LENGTH)} caratteri` } };
  }
  return { ok: true, value: { testo } };
};
