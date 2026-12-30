import { useMemo } from 'react';
import { createCloudBackup } from '../services/cloudBackup/cloudBackup';
import { DriveAccess } from '../services/cloudBackup/driveAccess';
import { useKilometersDb, useMaintenanceDb, useNotesDb } from './useDbContext';

export const useCloudBackup = (access: DriveAccess) => {
  const maintenanceDb = useMaintenanceDb();
  const kmDb = useKilometersDb();
  const notesDb = useNotesDb();
  return useMemo(() => createCloudBackup(access, maintenanceDb, kmDb, notesDb), [access, maintenanceDb, kmDb, notesDb]);
};
