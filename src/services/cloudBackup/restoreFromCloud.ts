import { Kilometers } from '../../types/KilometersType';
import { Maintenance } from '../../types/MaintenanceType';

interface ReplaceableDb {
  deleteDatabase(): Promise<void>;
  bulkDocs(docs: object[]): Promise<object[]>;
}

export interface CloudData {
  maintenances: Maintenance[];
  km: Kilometers | null;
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
export const restoreFromCloud = async (cloud: CloudData, local: CloudData, maintenanceDb: ReplaceableDb, kmDb: ReplaceableDb): Promise<void> => {
  if (cloud.maintenances.length === 0 && !cloud.km) {
    throw new EmptyCloudError('No data in the cloud');
  }

  try {
    await replaceAll(maintenanceDb, cloud.maintenances);
    if (cloud.km) await replaceAll(kmDb, [cloud.km]);
  } catch (error) {
    // Each database is put back even when the other one fails.
    const rollbacks = await Promise.allSettled([replaceAll(maintenanceDb, local.maintenances), local.km && replaceAll(kmDb, [local.km])]);
    if (rollbacks.some(({ status }) => status === 'rejected')) throw new RollbackError('The local data could not be put back');
    throw error;
  }
};
