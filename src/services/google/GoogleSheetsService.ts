import { FirebaseAuthentication } from '@capacitor-firebase/authentication';
import { Maintenance } from '../../types/MaintenanceType';

const SCOPES = [
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/drive.file',
];

const TOKEN_KEY = 'goog_access_token';
const TOKEN_EXPIRY_KEY = 'goog_token_expiry';
const SHEET_ID_KEY = 'goog_sheet_id';
const SHEET_NAME_KEY = 'goog_sheet_name';

export interface SpreadsheetInfo {
  id: string;
  name: string;
}

export class GoogleSheetsService {
  async signIn(): Promise<void> {
    const result = await FirebaseAuthentication.signInWithGoogle({
      scopes: SCOPES,
    });

    const accessToken = result.credential?.accessToken;
    if (!accessToken) throw new Error('Nessun token ricevuto da Google');

    localStorage.setItem(TOKEN_KEY, accessToken);
    localStorage.setItem(TOKEN_EXPIRY_KEY, String(Date.now() + 3600 * 1000));
  }

  async signOut(): Promise<void> {
    await FirebaseAuthentication.signOut();
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(TOKEN_EXPIRY_KEY);
    localStorage.removeItem(SHEET_ID_KEY);
    localStorage.removeItem(SHEET_NAME_KEY);
  }

  isSignedIn(): boolean {
    const token = localStorage.getItem(TOKEN_KEY);
    const expiry = localStorage.getItem(TOKEN_EXPIRY_KEY);
    return !!(token && expiry && Date.now() < Number(expiry));
  }

  getSavedSheet(): SpreadsheetInfo | null {
    const id = localStorage.getItem(SHEET_ID_KEY);
    const name = localStorage.getItem(SHEET_NAME_KEY);
    if (id && name) return { id, name };
    return null;
  }

  saveSheet(sheet: SpreadsheetInfo): void {
    localStorage.setItem(SHEET_ID_KEY, sheet.id);
    localStorage.setItem(SHEET_NAME_KEY, sheet.name);
  }

  private async getToken(): Promise<string> {
    const token = localStorage.getItem(TOKEN_KEY);
    const expiry = localStorage.getItem(TOKEN_EXPIRY_KEY);

    if (token && expiry && Date.now() < Number(expiry) - 60_000) {
      return token;
    }

    // Token scaduto — ri-autentica
    await this.signIn();
    return localStorage.getItem(TOKEN_KEY)!;
  }

  async listSpreadsheets(): Promise<SpreadsheetInfo[]> {
    const token = await this.getToken();
    const url =
      "https://www.googleapis.com/drive/v3/files" +
      "?q=mimeType%3D'application%2Fvnd.google-apps.spreadsheet'" +
      "&fields=files(id%2Cname)&orderBy=modifiedTime+desc";

    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!res.ok) throw new Error('Errore nel recupero dei fogli Google');
    const data = await res.json();
    return data.files as SpreadsheetInfo[];
  }

  async createSpreadsheet(title: string): Promise<SpreadsheetInfo> {
    const token = await this.getToken();

    const res = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ properties: { title } }),
    });

    if (!res.ok) throw new Error('Errore nella creazione del foglio');
    const data = await res.json();
    return { id: data.spreadsheetId, name: title };
  }

  private async getFirstSheetTitle(spreadsheetId: string, token: string): Promise<string> {
    const res = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=sheets.properties.title`,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    const data = await res.json();
    return data.sheets?.[0]?.properties?.title ?? 'Sheet1';
  }

  async syncMaintenances(spreadsheetId: string, maintenances: Maintenance[]): Promise<void> {
    const token = await this.getToken();
    const sheetTitle = await this.getFirstSheetTitle(spreadsheetId, token);
    const range = encodeURIComponent(sheetTitle);

    // Svuota il foglio
    await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${range}:clear`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      },
    );

    // Scrivi header + righe
    const values = [
      ['Data', 'KM', 'Tipo', 'Costo (€)', 'Note'],
      ...maintenances.map((m) => [m.data, m.km, m.tipo, m.costo, m.note ?? '']),
    ];

    const res = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${range}?valueInputOption=USER_ENTERED`,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ values }),
      },
    );

    if (!res.ok) throw new Error('Errore durante la sincronizzazione');
  }
}

export const googleSheetsService = new GoogleSheetsService();
