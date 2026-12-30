import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'auto.beauty.app',
  appName: 'AutoBeauty',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  },
  android: {
    // Android 16 (API 36) enforces edge-to-edge: let Capacitor add margins for the system bars.
    adjustMarginsForEdgeToEdge: 'auto'
  }
};

export default config;
