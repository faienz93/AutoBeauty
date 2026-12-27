/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Set to 'false' to build without the donation links on the Info page. */
  readonly VITE_SHOW_DONATIONS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
