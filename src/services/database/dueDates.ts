import { DueDate, dueDateTypes } from '../../types/DueDateType';
import { findDueDateType } from '../../utils/dueDateRecord';
import type { PouchDbService } from './pouchDbService';

/** Returns the saved due dates, at most one for each type, in the order of the types. */
export const readDueDates = async (dueDatesDb: Pick<PouchDbService, 'allDocs'>): Promise<DueDate[]> => {
  const { rows } = await dueDatesDb.allDocs<DueDate>({ include_docs: true });
  return rows
    .filter((row) => findDueDateType(row.id) && row.doc)
    .map((row) => row.doc!)
    .sort((a, b) => dueDateTypes.indexOf(a.tipo) - dueDateTypes.indexOf(b.tipo));
};
