import { lazy, Suspense } from 'react';

// The cloud backup is opt-in: only VITE_ENABLE_CLOUD_SYNC=true builds include it.
const loadCloudBackup = async () => {
  const [{ default: CloudBackupItem }, { getDriveAccess }] = await Promise.all([
    import('./CloudBackupItem'),
    import('../services/cloudBackup/platformDriveAccess'),
  ]);
  const access = getDriveAccess();
  return { default: () => access && <CloudBackupItem access={access} /> };
};

// If it cannot load, only this section disappears.
const CloudBackup =
  import.meta.env.VITE_ENABLE_CLOUD_SYNC === 'true'
    ? lazy(() =>
        loadCloudBackup().catch((error) => {
          console.error('Cloud backup unavailable:', error);
          return { default: () => null };
        }),
      )
    : null;

const CloudSyncSection = () =>
  CloudBackup && (
    <Suspense fallback={null}>
      <CloudBackup />
    </Suspense>
  );

export default CloudSyncSection;
