import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { MaintenanceDbService } from './MaintenanceDbService';
import { KilometersDbService } from './LastKmDbService';
import { getEnv } from '../env';
import { KilometersDbCtx, MaintenanceDbCtx, SyncStatusCtx } from './databaseContext';
import { SyncService } from '../sync/SyncService';
import { SyncResult, SyncStatus } from '../sync/SyncTypes';

export interface SyncContextValue {
  syncStatus: SyncStatus;
  lastSyncResults: { maintenance: SyncResult; kilometers: SyncResult } | null;
  triggerSync: () => Promise<void>;
}

export const DatabaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const envVar = getEnv();

  const maintenanceDb = useMemo(() => new MaintenanceDbService(envVar?.car_table), [envVar?.car_table]);
  const kilometersDb = useMemo(() => new KilometersDbService(envVar?.km_table), [envVar?.km_table]);

  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [lastSyncResults, setLastSyncResults] = useState<SyncContextValue['lastSyncResults']>(null);

  const triggerSync = useCallback(async () => {
    if (!envVar?.car_table || !envVar?.km_table) return;
    setSyncStatus('syncing');
    try {
      const results = await SyncService.syncAll(maintenanceDb, kilometersDb, envVar.car_table, envVar.km_table);
      setLastSyncResults(results);
      if (results.maintenance.status === 'success' && results.kilometers.status === 'success') {
        setSyncStatus('success');
      } else if (results.maintenance.status === 'idle' && results.kilometers.status === 'idle') {
        setSyncStatus('idle');
      } else {
        setSyncStatus('error');
      }
    } catch {
      setSyncStatus('error');
    }
  }, [maintenanceDb, kilometersDb, envVar?.car_table, envVar?.km_table]);

  useEffect(() => {
    triggerSync();
  }, [triggerSync]);

  const syncContextValue = useMemo<SyncContextValue>(
    () => ({ syncStatus, lastSyncResults, triggerSync }),
    [syncStatus, lastSyncResults, triggerSync],
  );

  return (
    <SyncStatusCtx.Provider value={syncContextValue}>
      <MaintenanceDbCtx.Provider value={maintenanceDb}>
        <KilometersDbCtx.Provider value={kilometersDb}>{children}</KilometersDbCtx.Provider>
      </MaintenanceDbCtx.Provider>
    </SyncStatusCtx.Provider>
  );
};
