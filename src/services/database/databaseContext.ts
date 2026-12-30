import React from 'react';
import { MaintenanceDbService } from './MaintenanceDbService';
import { KilometersDbService } from './LastKmDbService';
import { NotesDbService } from './NotesDbService';

export const MaintenanceDbCtx = React.createContext<MaintenanceDbService | null>(null);
export const NotesDbCtx = React.createContext<NotesDbService | null>(null);
export const KilometersDbCtx = React.createContext<KilometersDbService | null>(null);
