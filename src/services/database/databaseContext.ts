import React from 'react';
import { MaintenanceDbService } from './MaintenanceDbService';
import { KilometersDbService } from './LastKmDbService';
import { NotesDbService } from './NotesDbService';
import { DueDatesDbService } from './DueDatesDbService';

export const MaintenanceDbCtx = React.createContext<MaintenanceDbService | null>(null);
export const NotesDbCtx = React.createContext<NotesDbService | null>(null);
export const DueDatesDbCtx = React.createContext<DueDatesDbService | null>(null);
export const KilometersDbCtx = React.createContext<KilometersDbService | null>(null);
