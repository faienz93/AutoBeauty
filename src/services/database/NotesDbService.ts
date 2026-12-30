import { PouchDbService } from './pouchDbService';

/** Names the database on users' phones: another value opens an empty one, and the saved Notes seem lost. */
export const NOTES_DB_NAME = 'autobeauty-notes';

export class NotesDbService extends PouchDbService {
  // The Notes are always read all together, so they need no index.
  protected async createSpecificIndexes(): Promise<void> {}
}
