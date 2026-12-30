import { useCallback } from 'react';
import { readNotes } from '../services/database/notes';
import { Note } from '../types/NoteType';
import { useNotesDb } from './useDbContext';

export const useFetchNotes = (): (() => Promise<Note[]>) => {
  const notesDb = useNotesDb();
  return useCallback(() => readNotes(notesDb), [notesDb]);
};
