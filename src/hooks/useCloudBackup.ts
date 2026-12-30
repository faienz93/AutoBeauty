import { useMemo } from 'react';
import { createCloudBackup } from '../services/cloudBackup/cloudBackup';
import { DriveAccess } from '../services/cloudBackup/driveAccess';
import { useKilometersDb, useMaintenanceDb } from './useDbContext';

export const useCloudBackup = (access: DriveAccess) => {
  const maintenanceDb = useMaintenanceDb();
  const kmDb = useKilometersDb();
  return useMemo(() => createCloudBackup(access, maintenanceDb, kmDb), [access, maintenanceDb, kmDb]);
};
