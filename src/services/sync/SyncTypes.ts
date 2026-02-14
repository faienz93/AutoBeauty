export interface RemoteDbConfig {
  remoteUrl: string;
  username: string;
  password: string;
  enabled: boolean;
}

export type SyncStatus = 'idle' | 'syncing' | 'success' | 'error' | 'offline';

export interface SyncResult {
  status: SyncStatus;
  message: string;
  docsWritten?: number;
  docsRead?: number;
  timestamp?: string;
}
