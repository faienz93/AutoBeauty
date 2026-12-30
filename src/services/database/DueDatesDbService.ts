import { PouchDbService } from './pouchDbService';

/** Names the database on users' phones: another value opens an empty one, and the saved due dates seem lost. */
export const DUE_DATES_DB_NAME = 'autobeauty-due-dates';

export class DueDatesDbService extends PouchDbService {
  // There is one due date for each type, so they need no index.
  protected async createSpecificIndexes(): Promise<void> {}
}
