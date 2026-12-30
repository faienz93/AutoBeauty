import { v4 as uuidv4 } from 'uuid';
import { CloudBackupError } from './errors';

const FILES_URL = 'https://www.googleapis.com/drive/v3/files';
const UPLOAD_URL = 'https://www.googleapis.com/upload/drive/v3/files';
const ABOUT_URL = 'https://www.googleapis.com/drive/v3/about';
const FILE_NAME = 'AutoBeauty backup.json';
const TIME_LIMIT_MS = 30_000;

export interface DriveFile {
  id: string;
  modifiedTime: string;
}

/** Gives a token for the request. Receives the token that Drive just refused, if any. */
export type TokenSource = (rejectedToken?: string) => Promise<string>;

const send = async (token: string, url: string, options: RequestInit) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIME_LIMIT_MS);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal, headers: { ...options.headers, Authorization: `Bearer ${token}` } });
    // The body is read here because the time limit covers it too.
    return { ok: response.ok, status: response.status, body: await response.text() };
  } catch {
    throw new CloudBackupError(
      controller.signal.aborted ? 'Google Drive non risponde. Riprova più tardi.' : 'Connessione assente. Controlla la rete e riprova.',
    );
  } finally {
    clearTimeout(timer);
  }
};

const reasonOf = (body: string): string | undefined => {
  try {
    return JSON.parse(body).error.errors[0].reason;
  } catch {
    return undefined;
  }
};

const refusal = (status: number, body: string) => {
  const reason = reasonOf(body);
  if (reason === 'storageQuotaExceeded') return new CloudBackupError('Il tuo Google Drive è pieno. Libera spazio e riprova.');
  if (status === 401) return new CloudBackupError("Google non ha accettato l'accesso. Riprova.");
  if (status === 404) return new CloudBackupError('Il backup non è più nel tuo Google Drive. Riprova.');
  if (status === 429 || status >= 500 || reason?.endsWith('LimitExceeded')) return new CloudBackupError('Google Drive non risponde. Riprova più tardi.');
  return new CloudBackupError(`Google Drive ha rifiutato la richiesta (errore ${status}).`);
};

/** Calls Drive, asking once for a new token when the current one has expired. Returns the body. */
const call = async (getToken: TokenSource, url: string, options: RequestInit = {}, acceptedStatus?: number): Promise<string> => {
  const token = await getToken();
  let response = await send(token, url, options);
  if (response.status === 401) response = await send(await getToken(token), url, options);
  if (!response.ok && response.status !== acceptedStatus) throw refusal(response.status, response.body);
  return response.body;
};

/** The backup files in the user's Drive, most recent first. Files in the trash are ignored. */
export const listFiles = async (getToken: TokenSource): Promise<DriveFile[]> => {
  const files: DriveFile[] = [];
  let pageToken: string | undefined;
  do {
    const query = new URLSearchParams({
      q: `name = '${FILE_NAME}' and trashed = false`,
      orderBy: 'modifiedTime desc',
      fields: 'nextPageToken,files(id,modifiedTime)',
      ...(pageToken && { pageToken }),
    });
    const page = JSON.parse(await call(getToken, `${FILES_URL}?${query}`));
    files.push(...page.files);
    pageToken = page.nextPageToken;
  } while (pageToken);
  return files;
};

export const readFile = (getToken: TokenSource, id: string) => call(getToken, `${FILES_URL}/${id}?alt=media`);

export const createFile = async (getToken: TokenSource, content: string): Promise<void> => {
  const boundary = `autobeauty-${uuidv4()}`;
  const metadata = JSON.stringify({ name: FILE_NAME, mimeType: 'application/json' });
  const body = [
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n`,
    `--${boundary}\r\nContent-Type: application/json\r\n\r\n${content}\r\n`,
    `--${boundary}--`,
  ].join('');
  await call(getToken, `${UPLOAD_URL}?uploadType=multipart`, {
    method: 'POST',
    headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
    body,
  });
};

export const replaceFile = async (getToken: TokenSource, id: string, content: string): Promise<void> => {
  await call(getToken, `${UPLOAD_URL}/${id}?uploadType=media`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: content });
};

/** Deletes the file for good, without moving it to the trash. A file that is already gone is not an error. */
export const deleteFile = async (getToken: TokenSource, id: string): Promise<void> => {
  await call(getToken, `${FILES_URL}/${id}`, { method: 'DELETE' }, 404);
};

/** The email of the account that gave the token. */
export const readAccount = async (token: string): Promise<string | undefined> => {
  const { ok, body } = await send(token, `${ABOUT_URL}?fields=user(emailAddress)`, {});
  return ok ? JSON.parse(body).user?.emailAddress : undefined;
};
