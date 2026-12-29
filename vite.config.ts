import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// Without these the app opens a database called "undefined", and the user's saved data seems lost.
const requireDatabaseNames = (env: Record<string, string>) => {
  const name = env.VITE_ENV_NAME || '<VITE_ENV_NAME>';
  const missing = [
    'VITE_ENV_NAME',
    `VITE_${name}_CAR_TABLE`,
    `VITE_${name}_KM_TABLE`
  ].filter((key) => !env[key]);
  if (missing.length > 0)
    throw new Error(
      `Missing in .env: ${missing.join(', ')}. See "Environment Setup" in CLAUDE.md.`
    );
};

// https://vite.dev/config/
export default defineConfig(({ command, mode }) => {
  if (command === 'build') requireDatabaseNames(loadEnv(mode, process.cwd()));

  return {
    plugins: [react()],
    define: { global: 'window' }
  };
});
