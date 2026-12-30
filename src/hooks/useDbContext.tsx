import { useContext } from 'react';
import { MaintenanceDbCtx, KilometersDbCtx, NotesDbCtx } from '../services/database/databaseContext';

// Hook personalizzato per il database delle manutenzioni
export const useMaintenanceDb = () => {
  const context = useContext(MaintenanceDbCtx);
  if (!context) {
    throw new Error('useMaintenanceDb must be used within a MaintenanceDbCtx.Provider');
  }
  return context;
};

// Hook personalizzato per il database dei chilometri
export const useKilometersDb = () => {
  const context = useContext(KilometersDbCtx);
  if (!context) {
    throw new Error('useKilometersDb must be used within a KilometersDbCtx.Provider');
  }
  return context;
};

export const useNotesDb = () => {
  const context = useContext(NotesDbCtx);
  if (!context) {
    throw new Error('useNotesDb must be used within a NotesDbCtx.Provider');
  }
  return context;
};
