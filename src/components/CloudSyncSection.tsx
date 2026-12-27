import { lazy, Suspense } from 'react';

// Cloud sync is opt-in: only VITE_ENABLE_CLOUD_SYNC=true builds load (and initialise) Firebase.
// If Firebase cannot start, e.g. because its keys are missing, only this section disappears.
const CloudSyncItem =
  import.meta.env.VITE_ENABLE_CLOUD_SYNC === 'true'
    ? lazy(() =>
        import('./CloudSyncItem').catch((error) => {
          console.error('Cloud sync unavailable:', error);
          return { default: () => <></> };
        }),
      )
    : null;

const CloudSyncSection = () =>
  CloudSyncItem && (
    <Suspense fallback={null}>
      <CloudSyncItem />
    </Suspense>
  );

export default CloudSyncSection;
