import { Note } from '../../types/NoteType';
import { isNoteId } from '../../utils/noteRecord';
import type { PouchDbService } from './pouchDbService';

/** Returns the saved Notes, the most recently changed first. */
export const readNotes = async (notesDb: Pick<PouchDbService, 'allDocs'>): Promise<Note[]> => {
  const { rows } = await notesDb.allDocs<Note>({ include_docs: true });
  return rows
    .filter((row) => isNoteId(row.id) && row.doc)
    .map((row) => row.doc!)
    .sort((a, b) => b.modificato.localeCompare(a.modificato));
};
