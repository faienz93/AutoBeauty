import { DRIVE_FILE_SCOPE, DriveAccess } from './driveAccess';
import { CancelledError, CloudBackupError } from './errors';

const SCRIPT_URL = 'https://accounts.google.com/gsi/client';
const SCRIPT_TIME_LIMIT_MS = 30_000;
// Public: it names the app to Google and works only from the web addresses registered there.
const CLIENT_ID = '666670774455-jt0oj893nunmp5s7340ifseg9thgcjfk.apps.googleusercontent.com';

// The part of Google Identity Services used here.
// REF: https://developers.google.com/identity/oauth2/web/reference/js-reference
interface TokenResponse {
  access_token?: string;
  error?: string;
}
interface GoogleOAuth2 {
  initTokenClient(config: {
    client_id: string;
    scope: string;
    prompt: '' | 'select_account';
    login_hint?: string;
    callback: (response: TokenResponse) => void;
    error_callback: (error: { type: string }) => void;
  }): { requestAccessToken(): void };
  hasGrantedAllScopes(response: TokenResponse, scope: string): boolean;
}

const loadedLibrary = () => (window as { google?: { accounts?: { oauth2?: GoogleOAuth2 } } }).google?.accounts?.oauth2;

const loadLibrary = (): Promise<GoogleOAuth2> =>
  new Promise((resolve, reject) => {
    const library = loadedLibrary();
    if (library) return resolve(library);

    const script = document.createElement('script');
    const finish = () => {
      clearTimeout(timer);
      const loaded = loadedLibrary();
      if (loaded) return resolve(loaded);
      // Removed so that the next tap can load it again.
      script.remove();
      reject(new CloudBackupError('Impossibile contattare Google. Controlla la rete e riprova.'));
    };
    const timer = setTimeout(finish, SCRIPT_TIME_LIMIT_MS);
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = finish;
    script.onerror = finish;
    document.head.append(script);
  });

export const browserDriveAccess: DriveAccess = {
  async getAccessToken({ chooseAccount, account }) {
    const oauth2 = await loadLibrary();
    return new Promise((resolve, reject) => {
      oauth2
        .initTokenClient({
          client_id: CLIENT_ID,
          scope: DRIVE_FILE_SCOPE,
          prompt: chooseAccount ? 'select_account' : '',
          login_hint: account,
          callback: (response) => {
            if (response.error === 'access_denied') return reject(new CancelledError());
            if (response.error || !response.access_token) return reject(new CloudBackupError('Accesso a Google non riuscito. Riprova.'));
            if (!oauth2.hasGrantedAllScopes(response, DRIVE_FILE_SCOPE)) {
              return reject(new CloudBackupError('Per il backup serve il permesso di salvare file nel tuo Google Drive.'));
            }
            resolve(response.access_token);
          },
          error_callback: ({ type }) => {
            if (type === 'popup_closed') return reject(new CancelledError());
            const blocked = type === 'popup_failed_to_open';
            reject(
              new CloudBackupError(
                blocked ? 'Il browser ha bloccato la finestra di Google. Consenti i popup e riprova.' : 'Accesso a Google non riuscito. Riprova.',
              ),
            );
          },
        })
        .requestAccessToken();
    });
  },
};
