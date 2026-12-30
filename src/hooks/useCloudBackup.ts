import { useMemo } from 'react';
import { createCloudBackup } from '../services/cloudBackup/cloudBackup';
import { DriveAccess } from '../services/cloudBackup/driveAccess';
import { useDueDatesDb, useKilometersDb, useMaintenanceDb, useNotesDb } from './useDbContext';

export const useCloudBackup = (access: DriveAccess) => {
  const maintenanceDb = useMaintenanceDb();
  const kmDb = useKilometersDb();
  const notesDb = useNotesDb();
  const dueDatesDb = useDueDatesDb();
  return useMemo(() => createCloudBackup(access, maintenanceDb, kmDb, notesDb, dueDatesDb), [access, maintenanceDb, kmDb, notesDb, dueDatesDb]);
};
