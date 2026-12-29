import { readFileSync } from 'node:fs';
import type { CapacitorConfig } from '@capacitor/cli';

// Without VITE_ENABLE_CLOUD_SYNC=true the native Firebase plugin is left out of the app.
const cloudSync = process.env.VITE_ENABLE_CLOUD_SYNC === 'true';
const dependencies = Object.keys(
  JSON.parse(readFileSync('package.json', 'utf8')).dependencies
);

const config: CapacitorConfig = {
  appId: 'auto.beauty.app',
  appName: 'AutoBeauty',
  webDir: 'dist',
  includePlugins: dependencies.filter(
    (name) => cloudSync || name !== '@capacitor-firebase/authentication'
  ),
  server: {
    androidScheme: 'https'
  },
  plugins: {
    FirebaseAuthentication: {
      skipNativeAuth: false,
      providers: ['google.com'],
      clientId:
        '666670774455-jt0oj893nunmp5s7340ifseg9thgcjfk.apps.googleusercontent.com'
    }
  },
  android: {
    // Android 16 (API 36) enforces edge-to-edge: let Capacitor add margins for the system bars.
    adjustMarginsForEdgeToEdge: 'auto'
  }
};

export default config;
