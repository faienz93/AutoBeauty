import React, { useMemo } from 'react';
import { MaintenanceDbService } from './MaintenanceDbService';
import { KilometersDbService } from './LastKmDbService';
import { NOTES_DB_NAME, NotesDbService } from './NotesDbService';
import { getEnv } from '../env';
import { KilometersDbCtx, MaintenanceDbCtx, NotesDbCtx } from './databaseContext';

export const DatabaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const envVar = getEnv();

  const maintenanceDb = useMemo(() => new MaintenanceDbService(envVar?.car_table), [envVar?.car_table]);

  const kilometersDb = useMemo(() => new KilometersDbService(envVar?.km_table), [envVar?.km_table]);

  const notesDb = useMemo(() => new NotesDbService(NOTES_DB_NAME), []);

  return (
    <MaintenanceDbCtx.Provider value={maintenanceDb}>
      <KilometersDbCtx.Provider value={kilometersDb}>
        <NotesDbCtx.Provider value={notesDb}>{children}</NotesDbCtx.Provider>
      </KilometersDbCtx.Provider>
    </MaintenanceDbCtx.Provider>
  );
};
