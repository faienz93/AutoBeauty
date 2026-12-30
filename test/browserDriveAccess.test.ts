import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { browserDriveAccess } from '../src/services/cloudBackup/browserDriveAccess';
import {
  CancelledError,
  CloudBackupError
} from '../src/services/cloudBackup/errors';

type Config = {
  prompt: string;
  login_hint?: string;
  callback: (response: { access_token?: string; error?: string }) => void;
  error_callback: (error: { type: string }) => void;
};

const scripts = () =>
  document.querySelectorAll<HTMLScriptElement>('script[src*="google.com"]');

let config: Config;
let answer: () => void;
let granted: boolean;
const installLibrary = () =>
  vi.stubGlobal('google', {
    accounts: {
      oauth2: {
        initTokenClient: (received: Config) => {
          config = received;
          return { requestAccessToken: () => answer() };
        },
        hasGrantedAllScopes: () => granted
      }
    }
  });

beforeEach(() => {
  granted = true;
  answer = () => config.callback({ access_token: 'token' });
});
afterEach(() => {
  vi.unstubAllGlobals();
  scripts().forEach((script) => script.remove());
});

describe('Google library', () => {
  it('loads only when a token is needed', async () => {
    expect(scripts()).toHaveLength(0);
    const token = browserDriveAccess.getAccessToken({ chooseAccount: true });
    expect(scripts()).toHaveLength(1);
    installLibrary();
    scripts()[0].dispatchEvent(new Event('load'));
    expect(await token).toBe('token');
  });

  it('can load again after a failure', async () => {
    const token = browserDriveAccess.getAccessToken({ chooseAccount: true });
    scripts()[0].dispatchEvent(new Event('error'));
    await expect(token).rejects.toBeInstanceOf(CloudBackupError);
    expect(scripts()).toHaveLength(0);
  });
});

describe('Google window', () => {
  beforeEach(installLibrary);

  it('lets the user choose the account, or reuses the known one', async () => {
    await browserDriveAccess.getAccessToken({ chooseAccount: true });
    expect(config.prompt).toBe('select_account');
    await browserDriveAccess.getAccessToken({
      chooseAccount: false,
      account: 'marta@example.com'
    });
    expect(config.prompt).toBe('');
    expect(config.login_hint).toBe('marta@example.com');
  });

  it.each([
    ['closed', () => config.error_callback({ type: 'popup_closed' })],
    ['refused', () => config.callback({ error: 'access_denied' })]
  ])('is not a failure when %s by the user', async (_, reply) => {
    answer = reply;
    await expect(
      browserDriveAccess.getAccessToken({ chooseAccount: true })
    ).rejects.toBeInstanceOf(CancelledError);
  });

  it('says when the browser blocks it', async () => {
    answer = () => config.error_callback({ type: 'popup_failed_to_open' });
    await expect(
      browserDriveAccess.getAccessToken({ chooseAccount: true })
    ).rejects.toThrow(/Consenti i popup/);
  });

  it('says when the Drive permission is not given', async () => {
    granted = false;
    await expect(
      browserDriveAccess.getAccessToken({ chooseAccount: true })
    ).rejects.toThrow(/serve il permesso/);
  });
});
