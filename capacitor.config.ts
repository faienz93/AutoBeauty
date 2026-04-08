import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'auto.beauty.app',
  appName: 'AutoBeauty',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  },
  plugins: {
    FirebaseAuthentication: {
      skipNativeAuth: false,
      providers: ['google.com'],
      clientId: '666670774455-jt0oj893nunmp5s7340ifseg9thgcjfk.apps.googleusercontent.com',
    },
  },
};

export default config;
