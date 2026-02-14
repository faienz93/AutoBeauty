import React from 'react';
import { MaintenanceDbService } from './MaintenanceDbService';
import { KilometersDbService } from './LastKmDbService';
import type { SyncContextValue } from './DatabaseProvider';

export const MaintenanceDbCtx = React.createContext<MaintenanceDbService | null>(null);
export const KilometersDbCtx = React.createContext<KilometersDbService | null>(null);
export const SyncStatusCtx = React.createContext<SyncContextValue | null>(null);
