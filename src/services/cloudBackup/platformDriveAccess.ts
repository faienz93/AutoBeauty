import { Capacitor } from '@capacitor/core';
import { androidDriveAccess } from './androidDriveAccess';
import { browserDriveAccess } from './browserDriveAccess';
import { DriveAccess } from './driveAccess';

const accesses: Record<string, DriveAccess | undefined> = { android: androidDriveAccess, web: browserDriveAccess };

/** The Drive access of the platform the app runs on, or null where the backup does not exist (iOS). */
export const getDriveAccess = (): DriveAccess | null => accesses[Capacitor.getPlatform()] ?? null;
