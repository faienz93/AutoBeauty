import { Kilometers } from '../../types/KilometersType';
import type { PouchDbService } from './pouchDbService';

/** Returns the saved Manual km, or null when the user never entered one. Any other failure is thrown. */
export const readManualKm = async (kmDb: Pick<PouchDbService, 'get'>): Promise<Kilometers | null> => {
  try {
    return await kmDb.get<Kilometers>('manual-km');
  } catch (error) {
    if ((error as { status?: number } | null)?.status === 404) return null;
    throw error;
  }
};
