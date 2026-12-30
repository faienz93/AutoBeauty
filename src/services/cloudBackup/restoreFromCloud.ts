import { DueDate } from '../../types/DueDateType';
import { Kilometers } from '../../types/KilometersType';
import { Maintenance } from '../../types/MaintenanceType';
import { Note } from '../../types/NoteType';

interface ReplaceableDb {
  deleteDatabase(): Promise<void>;
  bulkDocs(docs: object[]): Promise<object[]>;
}

export interface CloudData {
  maintenances: Maintenance[];
  km: Kilometers | null;
  /** Null when the backup is older than the Notes: the ones on the phone stay. An empty list replaces them. */
  notes: Note[] | null;
  /** Null when the backup is older than the due dates, with the same effect. */
  dueDates: DueDate[] | null;
}

export class EmptyCloudError extends Error {}

/** The restore failed and the local data could not be put back. */
export class RollbackError extends Error {}

// A recreated PouchDB rejects documents that still carry their old revision.
const withoutRev = <T extends { _rev?: string }>(doc: T) => {
  const { _rev, ...data } = doc;
  void _rev;
  return data;
};

const replaceAll = async (db: ReplaceableDb, docs: object[]) => {
  await db.deleteDatabase();
  if (docs.length === 0) return;
  // bulkDocs reports per-document failures in its result instead of throwing.
  const results = await db.bulkDocs(docs.map(withoutRev));
  if (results.some((result) => 'error' in result)) {
    throw new Error('Some documents could not be written');
  }
};

/**
 * Replaces the local data with the cloud copy. Nothing is deleted when the cloud is empty,
 * and the local data is put back if writing the cloud copy fails halfway.
 */
export const restoreFromCloud = async (
  cloud: CloudData,
  local: CloudData,
  maintenanceDb: ReplaceableDb,
  kmDb: ReplaceableDb,
  notesDb: ReplaceableDb,
  dueDatesDb: ReplaceableDb,
): Promise<void> => {
  if (cloud.maintenances.length === 0 && !cloud.km && !cloud.notes?.length && !cloud.dueDates?.length) {
    throw new EmptyCloudError('No data in the cloud');
  }

  const replacements = [
    { db: maintenanceDb, docs: cloud.maintenances, localDocs: local.maintenances },
    ...(cloud.notes ? [{ db: notesDb, docs: cloud.notes, localDocs: local.notes }] : []),
    ...(cloud.dueDates ? [{ db: dueDatesDb, docs: cloud.dueDates, localDocs: local.dueDates }] : []),
    // Last, because the rollback does not remove a Manual km that the phone did not have.
    ...(cloud.km ? [{ db: kmDb, docs: [cloud.km], localDocs: local.km && [local.km] }] : []),
  ];
  const started: typeof replacements = [];

  try {
    for (const replacement of replacements) {
      started.push(replacement);
      await replaceAll(replacement.db, replacement.docs);
    }
  } catch (error) {
    // Each started database is put back even when another one fails. The others still hold their data: rewriting them could lose it.
    const rollbacks = await Promise.allSettled(started.map(async ({ db, localDocs }) => localDocs && replaceAll(db, localDocs)));
    if (rollbacks.some(({ status }) => status === 'rejected')) throw new RollbackError('The local data could not be put back');
    throw error;
  }
};
