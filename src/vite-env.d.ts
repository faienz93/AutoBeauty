/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Set to 'false' to build without the donation links on the Info page. */
  readonly VITE_SHOW_DONATIONS?: string;
  /** Set to 'true' to build with the backup to the user's Google Drive. */
  readonly VITE_ENABLE_CLOUD_SYNC?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
