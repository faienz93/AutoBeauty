import { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import DeleteAllItem from '../src/components/DeleteAllItems';
import CloudBackupItem from '../src/components/CloudBackupItem';
import {
  DriveAccess,
  TokenRequest
} from '../src/services/cloudBackup/driveAccess';
import {
  CancelledError,
  CloudBackupError
} from '../src/services/cloudBackup/errors';

type Doc = { _id: string; _rev?: string; [field: string]: unknown };

class FakeDb {
  failedWrites = 0;
  constructor(public docs: Doc[] = []) {}

  deleteDatabase = async () => {
    this.docs = [];
  };
  // Like PouchDB: a failed document is reported in the result.
  bulkDocs = async (docs: Doc[]) => {
    if (this.failedWrites > 0) {
      this.failedWrites--;
      return docs.map(() => ({ error: true, name: 'conflict' }));
    }
    this.docs = [...this.docs, ...docs];
    return docs.map(({ _id }) => ({ ok: true, id: _id }));
  };

  get = async (id: string) => {
    const doc = this.docs.find((saved) => saved._id === id);
    if (!doc) throw Object.assign(new Error('missing'), { status: 404 });
    return doc;
  };
  allDocs = async () => ({
    rows: this.docs.map((doc) => ({ id: doc._id, doc }))
  });
}

type StoredFile = { id: string; modifiedTime: string; content: string };

// Answers the HTTP requests of the app from memory.
class FakeDrive {
  files: StoredFile[] = [];
  validTokens = new Set<string>();
  requests = 0;
  offline = false;
  full = false;
  silent = false;
  accountHidden = false;

  add(content: object | string, modifiedTime = '2026-12-01T10:00:00.000Z') {
    this.files.push({
      id: `file-${this.files.length + 1}`,
      modifiedTime,
      content: typeof content === 'string' ? content : JSON.stringify(content)
    });
  }

  fetch = async (input: string, options: RequestInit = {}) => {
    this.requests++;
    if (this.offline) throw new TypeError('Failed to fetch');
    if (this.silent) {
      return new Promise<Response>((_, reject) => {
        options.signal!.addEventListener('abort', () =>
          reject(new DOMException('Aborted', 'AbortError'))
        );
      });
    }
    const url = new URL(input);
    const method = options.method ?? 'GET';
    const token = new Headers(options.headers)
      .get('Authorization')!
      .replace('Bearer ', '');
    if (!this.validTokens.has(token)) return this.error(401, 'authError');

    if (url.pathname === '/drive/v3/about') {
      if (this.accountHidden) return this.error(403, 'forbidden');
      // Tokens are 'account' or 'account:anything'.
      const emailAddress = `${token.split(':')[0]}@example.com`;
      return Response.json({ user: { emailAddress } });
    }
    if (url.pathname.startsWith('/upload/') && this.full) {
      return this.error(403, 'storageQuotaExceeded');
    }
    const file = this.files.find(({ id }) => url.pathname.endsWith(`/${id}`));
    if (method === 'PATCH' && file) {
      file.content = options.body as string;
      return Response.json({ id: file.id });
    }
    if (method === 'DELETE' && file) {
      this.files = this.files.filter((other) => other !== file);
      return new Response(null, { status: 204 });
    }
    if (method === 'POST') {
      const [, metadata, content] = (options.body as string)
        .split(/--autobeauty-[\w-]+/)
        .map((part) => part.split('\r\n\r\n')[1]);
      expect(JSON.parse(metadata).name).toBe('AutoBeauty backup.json');
      this.add(content.trimEnd());
      return Response.json({ id: this.files.length });
    }
    if (file) return new Response(file.content);
    if (url.pathname !== '/drive/v3/files') return this.error(404, 'notFound');
    expect(url.searchParams.get('q')).toBe(
      "name = 'AutoBeauty backup.json' and trashed = false"
    );
    const files = [...this.files].sort((a, b) =>
      b.modifiedTime.localeCompare(a.modifiedTime)
    );
    return Response.json({ files });
  };

  private error(status: number, reason: string) {
    return Response.json({ error: { errors: [{ reason }] } }, { status });
  }
}

class FakeAccess implements DriveAccess {
  requests: TokenRequest[] = [];
  answers: (string | Error)[] = [];

  constructor(private drive: FakeDrive) {}

  getAccessToken = async (request: TokenRequest) => {
    this.requests.push(request);
    const answer = this.answers.shift() ?? 'marta';
    if (answer instanceof Error) throw answer;
    this.drive.validTokens.add(answer);
    return answer;
  };
}

// Read when DeleteAllItems is loaded.
vi.hoisted(() => vi.stubEnv('VITE_ENABLE_CLOUD_SYNC', 'true'));

const state = vi.hoisted(() => ({
  maintenanceDb: null as unknown,
  kmDb: null as unknown,
  notesDb: null as unknown,
  dueDatesDb: null as unknown
}));

vi.mock('../src/hooks/useDbContext', () => ({
  useMaintenanceDb: () => state.maintenanceDb,
  useKilometersDb: () => state.kmDb,
  useNotesDb: () => state.notesDb,
  useDueDatesDb: () => state.dueDatesDb
}));

type AlertButton = string | { text: string; handler?: () => void };
vi.mock('@ionic/react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@ionic/react')>()),
  IonButton: ({
    children,
    disabled,
    onClick
  }: {
    children: ReactNode;
    disabled?: boolean;
    onClick: () => void;
  }) => (
    <button disabled={disabled} onClick={onClick}>
      {children}
    </button>
  ),
  IonAlert: (props: {
    isOpen: boolean;
    message: string;
    buttons: AlertButton[];
    onDidDismiss: () => void;
  }) =>
    props.isOpen && (
      <div role="alertdialog">
        <p>{props.message}</p>
        {props.buttons.map((button) => {
          const { text, handler } =
            typeof button === 'string'
              ? { text: button, handler: undefined }
              : button;
          return (
            <button
              key={text}
              onClick={() => {
                handler?.();
                props.onDidDismiss();
              }}
            >
              {text}
            </button>
          );
        })}
      </div>
    ),
  IonToast: ({ isOpen, message }: { isOpen: boolean; message?: string }) =>
    isOpen ? <output>{message}</output> : null
}));

const maintenance = {
  _id: 'mnt-1',
  data: '10 mag 2025',
  km: 100,
  costo: 45.5,
  tipo: 'Gomme',
  note: 'Quattro stagioni'
};
const manualKm = { data: '11 mag 2025', km: 200 };
const note = {
  _id: 'note-1',
  testo: 'Gomme invernali in garage',
  modificato: '2026-11-02T09:30:00.000Z'
};
// The format before the Notes.
const savedBackup = {
  formatVersion: 1,
  savedAt: '2026-11-20T10:00:00.000Z',
  maintenances: [
    { ...maintenance, _id: 'mnt-drive-1', km: 300 },
    { ...maintenance, _id: 'mnt-drive-2', km: 400 }
  ],
  manualKm: { data: '12 mag 2025', km: 500 }
};
const backupWithNotes = {
  ...savedBackup,
  formatVersion: 2,
  notes: [
    { ...note, _id: 'note-drive-1', testo: 'Pressione 2,3\nRuotino 4,2' },
    { ...note, _id: 'note-drive-2', testo: '<b>Carrozziere</b>' }
  ]
};
const bollo = { _id: 'due-bollo', tipo: 'Bollo', scadenza: '2027-01-31' };
const insurance = {
  _id: 'due-assicurazione',
  tipo: 'Assicurazione',
  scadenza: '2027-06-15'
};
const backupWithDueDates = {
  ...backupWithNotes,
  formatVersion: 3,
  dueDates: [insurance]
};

let maintenanceDb: FakeDb;
let kmDb: FakeDb;
let notesDb: FakeDb;
let dueDatesDb: FakeDb;
let drive: FakeDrive;
let access: FakeAccess;

beforeEach(() => {
  localStorage.clear();
  state.maintenanceDb = maintenanceDb = new FakeDb([
    { _id: '_design/idx-km' },
    { ...maintenance, _rev: '3-a' }
  ]);
  state.kmDb = kmDb = new FakeDb([
    { _id: 'manual-km', _rev: '1-b', ...manualKm }
  ]);
  state.notesDb = notesDb = new FakeDb();
  state.dueDatesDb = dueDatesDb = new FakeDb();
  drive = new FakeDrive();
  access = new FakeAccess(drive);
  vi.stubGlobal('fetch', drive.fetch);
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const open = () => render(<CloudBackupItem access={access} />);
const tap = (name: string) =>
  fireEvent.click(screen.getByRole('button', { name }));
const message = async () => (await screen.findByRole('status')).textContent;
const question = async () =>
  (await screen.findByRole('alertdialog')).textContent;
const settled = () =>
  waitFor(() =>
    expect(screen.getByRole('button', { name: 'Salva backup' })).toBeEnabled()
  );
const savedFile = (index = 0) => JSON.parse(drive.files[index].content);

describe('Before any tap', () => {
  it('contacts nobody', () => {
    open();
    expect(screen.getByText(/La copia va nel tuo Google Drive/)).toBeVisible();
    expect(drive.requests).toBe(0);
    expect(access.requests).toEqual([]);
  });
});

describe('Saving', () => {
  it('creates the file the first time and shows the date', async () => {
    open();
    expect(screen.queryByText(/Ultimo backup/)).toBeNull();
    tap('Salva backup');
    expect(await message()).toBe(
      'Backup salvato: 1 manutenzione, 0 note e 0 scadenze.'
    );
    expect(savedFile()).toEqual({
      formatVersion: 3,
      savedAt: expect.any(String),
      maintenances: [maintenance],
      manualKm,
      notes: [],
      dueDates: []
    });
    expect(screen.getByText(/Ultimo backup/)).toBeVisible();
  });

  it('replaces the existing backup only after a confirmation', async () => {
    drive.add(savedBackup);
    open();
    tap('Salva backup');
    expect(await question()).toMatch(/20 nov 2026.*con 2 manutenzioni/);
    expect(savedFile()).toEqual(savedBackup);
    tap('Sostituisci');
    expect(await message()).toBe(
      'Backup salvato: 1 manutenzione, 0 note e 0 scadenze.'
    );
    expect(drive.files).toHaveLength(1);
    expect(savedFile().maintenances).toEqual([maintenance]);
  });

  it('keeps the existing backup when the user refuses', async () => {
    drive.add(savedBackup);
    open();
    tap('Salva backup');
    await question();
    tap('Annulla');
    await settled();
    expect(savedFile()).toEqual(savedBackup);
  });

  it('does not replace a backup that changed after the question', async () => {
    drive.add(savedBackup);
    open();
    tap('Salva backup');
    await question();
    drive.files[0].modifiedTime = '2026-12-02T10:00:00.000Z';
    tap('Sostituisci');
    expect(await message()).toMatch(/è appena cambiato/);
    expect(savedFile()).toEqual(savedBackup);
  });

  it('can replace a damaged file, and says that it is damaged', async () => {
    drive.add('{ broken');
    open();
    tap('Salva backup');
    expect(await question()).toMatch(/1 dic 2026.*non si riesce a leggere/);
    tap('Sostituisci');
    await message();
    expect(savedFile().maintenances).toEqual([maintenance]);
  });

  it('does not replace a backup made by a newer app', async () => {
    const newer = { ...savedBackup, formatVersion: 4 };
    drive.add(newer);
    open();
    tap('Salva backup');
    expect(await message()).toMatch(/Aggiorna l'app/);
    expect(savedFile()).toEqual(newer);
  });

  it('is refused when the phone is empty', async () => {
    maintenanceDb.docs = [];
    kmDb.docs = [];
    drive.add(savedBackup);
    open();
    tap('Salva backup');
    expect(await message()).toMatch(/Non ci sono dati da salvare/);
    expect(access.requests).toEqual([]);
    expect(savedFile()).toEqual(savedBackup);
  });

  it.each([
    ['missing', []],
    [
      'the default 0',
      [{ _id: 'manual-km', _rev: '1-b', data: '1 gen 2025', km: 0 }]
    ]
  ])('writes null when the Manual km is %s', async (_, docs) => {
    kmDb.docs = docs;
    open();
    tap('Salva backup');
    await message();
    expect(savedFile().manualKm).toBeNull();
  });

  it('works with a Manual km and no Maintenance', async () => {
    maintenanceDb.docs = [];
    open();
    tap('Salva backup');
    expect(await message()).toBe(
      'Backup salvato: 0 manutenzioni, 0 note e 0 scadenze.'
    );
    expect(savedFile()).toMatchObject({ maintenances: [], manualKm });
  });

  it('names an old record that breaks the rules', async () => {
    maintenanceDb.docs.push({ ...maintenance, _id: 'mnt-2', km: 0 });
    open();
    tap('Salva backup');
    expect(await question()).toContain(
      'Gomme, 10 mag 2025, 0 km: I KM devono essere almeno 1.'
    );
    expect(drive.files).toEqual([]);
  });

  it('stops when the Manual km cannot be read', async () => {
    kmDb.get = async () => {
      throw new Error('disk error');
    };
    open();
    tap('Salva backup');
    expect(await message()).toMatch(/non riuscita/);
    expect(drive.files).toEqual([]);
  });
});

describe('Restoring', () => {
  const phoneIsUnchanged = () => {
    expect(maintenanceDb.docs).toEqual([
      { _id: '_design/idx-km' },
      { ...maintenance, _rev: '3-a' }
    ]);
    expect(kmDb.docs).toEqual([{ _id: 'manual-km', _rev: '1-b', ...manualKm }]);
  };

  it('replaces the phone data after a confirmation', async () => {
    drive.add(savedBackup);
    open();
    tap('Ripristina backup');
    const text = await question();
    expect(text).toMatch(/20 nov 2026.*con 2 manutenzioni/);
    expect(text).toMatch(/1 manutenzione e il KM manuale \(200 km\)/);
    phoneIsUnchanged();
    tap('Ripristina');
    expect(await message()).toBe('Backup ripristinato: 2 manutenzioni.');
    expect(maintenanceDb.docs).toEqual(savedBackup.maintenances);
    expect(kmDb.docs).toEqual([{ _id: 'manual-km', ...savedBackup.manualKm }]);
  });

  it('brings back what was saved from another phone', async () => {
    const { unmount } = open();
    tap('Salva backup');
    await message();
    unmount();
    localStorage.clear();
    maintenanceDb.docs = [];
    kmDb.docs = [];
    open();
    tap('Ripristina backup');
    expect(await question()).toMatch(/non ci sono dati da sostituire/);
    tap('Ripristina');
    await message();
    expect(maintenanceDb.docs).toEqual([maintenance]);
    expect(kmDb.docs).toEqual([{ _id: 'manual-km', ...manualKm }]);
  });

  it('changes nothing when the user refuses', async () => {
    drive.add(savedBackup);
    open();
    tap('Ripristina backup');
    await question();
    tap('Annulla');
    await settled();
    phoneIsUnchanged();
  });

  it('keeps the Manual km of the phone when the backup has none', async () => {
    drive.add({ ...savedBackup, manualKm: null });
    open();
    tap('Ripristina backup');
    expect(await question()).toMatch(/Il KM manuale del telefono resta/);
    tap('Ripristina');
    await message();
    expect(maintenanceDb.docs).toEqual(savedBackup.maintenances);
    expect(kmDb.docs).toMatchObject([{ _id: 'manual-km', ...manualKm }]);
  });

  it('uses the most recent of more files', async () => {
    drive.add({ ...savedBackup, maintenances: [] }, '2026-10-01T10:00:00.000Z');
    drive.add(savedBackup, '2026-11-20T10:00:00.000Z');
    open();
    tap('Ripristina backup');
    expect(await question()).toMatch(/con 2 manutenzioni/);
  });

  const [first, second] = savedBackup.maintenances;
  it.each([
    ['no backup', null, /Nessun backup/],
    [
      'an empty backup',
      { ...savedBackup, maintenances: [], manualKm: null },
      /Il backup è vuoto/
    ],
    ['a damaged file', '{ broken', /danneggiato/],
    ['a newer format', { ...savedBackup, formatVersion: 4 }, /Aggiorna l'app/]
  ])('changes nothing with %s', async (_, content, expected) => {
    if (content) drive.add(content);
    open();
    tap('Ripristina backup');
    expect(await message()).toMatch(expected);
    phoneIsUnchanged();
  });

  it.each([
    [
      'a wrong field',
      { ...savedBackup, maintenances: [first, { ...second, tipo: 'Freni' }] },
      'Freni, 10 mag 2025, 400 km: Il tipo deve essere'
    ],
    [
      'a number written as text',
      { ...savedBackup, maintenances: [{ ...first, km: '300' }] },
      'Gomme, 10 mag 2025: I KM devono essere un numero'
    ],
    [
      'a Comment that is not text',
      { ...savedBackup, maintenances: [{ ...first, note: { a: 1 } }] },
      'Gomme, 10 mag 2025, 300 km: Il commento non è un testo.'
    ],
    [
      'a duplicate identifier',
      { ...savedBackup, maintenances: [first, { ...second, _id: first._id }] },
      'Gomme, 10 mag 2025, 400 km: identificativo doppio.'
    ],
    [
      'an identifier the app would not show',
      { ...savedBackup, maintenances: [{ ...first, _id: 'other-1' }] },
      'Gomme, 10 mag 2025, 300 km: identificativo non valido.'
    ],
    [
      'something that is not a record',
      { ...savedBackup, maintenances: [first, null] },
      'Manutenzione n. 2: identificativo non valido.'
    ],
    [
      'a wrong Manual km',
      { ...savedBackup, manualKm: { data: '12 mag 2025', km: 0 } },
      'KM manuale: I KM devono essere almeno 1.'
    ]
  ])('refuses the whole file for %s', async (_, content, expected) => {
    drive.add(content);
    open();
    tap('Ripristina backup');
    expect(await question()).toContain(expected);
    phoneIsUnchanged();
  });

  it('puts the phone data back when a write fails', async () => {
    drive.add(savedBackup);
    kmDb.failedWrites = 1;
    open();
    tap('Ripristina backup');
    await question();
    tap('Ripristina');
    expect(await message()).toMatch(/i dati del telefono non sono cambiati/);
    expect(maintenanceDb.docs).toContainEqual(maintenance);
    expect(maintenanceDb.docs).toHaveLength(1);
    expect(kmDb.docs).toEqual([{ _id: 'manual-km', ...manualKm }]);
  });
});

describe('Notes in the backup', () => {
  const savedNote = { ...note, _rev: '2-c' };
  const restore = async () => {
    open();
    tap('Ripristina backup');
    const text = await question();
    tap('Ripristina');
    return { text, outcome: await message() };
  };

  it('saves them and brings them back on another phone', async () => {
    notesDb.docs = [savedNote];
    const { unmount } = open();
    tap('Salva backup');
    expect(await message()).toBe(
      'Backup salvato: 1 manutenzione, 1 nota e 0 scadenze.'
    );
    expect(savedFile().notes).toEqual([note]);
    unmount();
    maintenanceDb.docs = [];
    kmDb.docs = [];
    notesDb.docs = [];
    const { text, outcome } = await restore();
    expect(text).toContain('con 1 manutenzione, 1 nota e 0 scadenze');
    expect(outcome).toBe(
      'Backup ripristinato: 1 manutenzione, 1 nota e 0 scadenze.'
    );
    expect(notesDb.docs).toEqual([note]);
  });

  it('can be the only thing on the phone', async () => {
    maintenanceDb.docs = [];
    kmDb.docs = [];
    notesDb.docs = [savedNote];
    const { unmount } = open();
    tap('Salva backup');
    expect(await message()).toBe(
      'Backup salvato: 0 manutenzioni, 1 nota e 0 scadenze.'
    );
    unmount();
    notesDb.docs = [];
    expect((await restore()).outcome).toMatch(/ripristinato/);
    expect(notesDb.docs).toEqual([note]);
  });

  it('replaces the ones on the phone and says how many', async () => {
    notesDb.docs = [savedNote, { ...savedNote, _id: 'note-2' }];
    drive.add(backupWithNotes);
    const { text } = await restore();
    expect(text).toContain(
      'sostituiti: 1 manutenzione, 2 note e il KM manuale (200 km).'
    );
    expect(notesDb.docs).toEqual(backupWithNotes.notes);
  });

  it('keeps the ones on the phone with a backup in the older format', async () => {
    notesDb.docs = [savedNote];
    drive.add(savedBackup);
    const { text } = await restore();
    expect(text).toContain('con 2 manutenzioni.');
    expect(text).toContain('Le note del telefono restano.');
    expect(notesDb.docs).toEqual([savedNote]);
  });

  it('removes the ones on the phone when the section is empty', async () => {
    notesDb.docs = [savedNote];
    drive.add({ ...backupWithNotes, notes: [] });
    const { text } = await restore();
    expect(text).toContain('con 2 manutenzioni e 0 note.');
    expect(text).toContain('1 manutenzione, 1 nota e il KM manuale');
    expect(notesDb.docs).toEqual([]);
  });

  it('refuses a file of the new format without the section', async () => {
    notesDb.docs = [savedNote];
    drive.add({ ...backupWithNotes, notes: undefined });
    open();
    tap('Ripristina backup');
    expect(await message()).toMatch(/danneggiato/);
    expect(notesDb.docs).toEqual([savedNote]);
  });

  it.each([
    [
      'only spaces',
      { ...note, testo: ' \n ' },
      'Nota n. 2: Scrivi il testo della nota.'
    ],
    [
      'too much text',
      { ...note, testo: 'Bollo'.repeat(401) },
      'Nota "BolloBolloBolloBolloBolloBolloBolloBollo": La nota non può superare i 2.000 caratteri.'
    ],
    [
      'a text of another type',
      { ...note, testo: 12 },
      'Nota n. 2: il testo non è valido.'
    ],
    [
      'a wrong date',
      { ...note, modificato: 'ieri' },
      'Nota "Gomme invernali in garage": la data di modifica non è valida.'
    ],
    [
      'a duplicate identifier',
      { ...note, _id: 'note-drive-1' },
      'Nota "Gomme invernali in garage": identificativo doppio.'
    ],
    [
      'an identifier the app would not show',
      { ...note, _id: 'mnt-9' },
      'Nota "Gomme invernali in garage": identificativo non valido.'
    ],
    ['no record', null, 'Nota n. 2: identificativo non valido.']
  ])('refuses the whole file for %s', async (_, wrong, expected) => {
    notesDb.docs = [savedNote];
    drive.add({ ...backupWithNotes, notes: [backupWithNotes.notes[0], wrong] });
    open();
    tap('Ripristina backup');
    expect(await question()).toContain(expected);
    expect(notesDb.docs).toEqual([savedNote]);
    expect(maintenanceDb.docs).toHaveLength(2);
  });

  it.each(['notes', 'Manual km'])(
    'puts everything back when the write of the %s fails',
    async (failing) => {
      notesDb.docs = [savedNote];
      kmDb.docs = failing === 'notes' ? [] : kmDb.docs;
      const kmBefore = kmDb.docs.length;
      (failing === 'notes' ? notesDb : kmDb).failedWrites = 1;
      drive.add(backupWithNotes);
      expect((await restore()).outcome).toMatch(
        /i dati del telefono non sono cambiati/
      );
      expect(notesDb.docs).toEqual([note]);
      expect(maintenanceDb.docs).toEqual([maintenance]);
      expect(kmDb.docs).toHaveLength(kmBefore);
    }
  );

  it('stops when they cannot be read', async () => {
    notesDb.allDocs = async () => {
      throw new Error('disk error');
    };
    open();
    tap('Salva backup');
    expect(await message()).toMatch(/non riuscita/);
    expect(drive.files).toEqual([]);
  });
});

describe('Due dates in the backup', () => {
  const savedBollo = { ...bollo, _rev: '2-c' };
  const restore = async () => {
    open();
    tap('Ripristina backup');
    const text = await question();
    tap('Ripristina');
    return { text, outcome: await message() };
  };

  it('can be the only thing on the phone, and come back on another one', async () => {
    maintenanceDb.docs = [];
    kmDb.docs = [];
    dueDatesDb.docs = [savedBollo];
    const { unmount } = open();
    tap('Salva backup');
    expect(await message()).toBe(
      'Backup salvato: 0 manutenzioni, 0 note e 1 scadenza.'
    );
    expect(savedFile().dueDates).toEqual([bollo]);
    unmount();
    dueDatesDb.docs = [];
    expect((await restore()).outcome).toBe(
      'Backup ripristinato: 0 manutenzioni, 0 note e 1 scadenza.'
    );
    expect(dueDatesDb.docs).toEqual([bollo]);
  });

  it('replaces the ones on the phone and says how many', async () => {
    dueDatesDb.docs = [savedBollo];
    drive.add(backupWithDueDates);
    const { text } = await restore();
    expect(text).toContain(
      'sostituiti: 1 manutenzione, 1 scadenza e il KM manuale (200 km).'
    );
    expect(dueDatesDb.docs).toEqual([insurance]);
  });

  it.each([
    [1, savedBackup],
    [2, backupWithNotes]
  ])('keeps the ones on the phone with format %i', async (_, backup) => {
    dueDatesDb.docs = [savedBollo];
    drive.add(backup);
    const { text } = await restore();
    expect(text).toContain('Le scadenze del telefono restano.');
    expect(dueDatesDb.docs).toEqual([savedBollo]);
  });

  it('removes the ones on the phone when the section is empty', async () => {
    dueDatesDb.docs = [savedBollo];
    drive.add({ ...backupWithDueDates, dueDates: [] });
    const { text } = await restore();
    expect(text).toContain('1 manutenzione, 1 scadenza e il KM manuale');
    expect(dueDatesDb.docs).toEqual([]);
  });

  it('refuses a file of the new format without the section', async () => {
    dueDatesDb.docs = [savedBollo];
    drive.add({ ...backupWithDueDates, dueDates: undefined });
    open();
    tap('Ripristina backup');
    expect(await message()).toMatch(/danneggiato/);
    expect(dueDatesDb.docs).toEqual([savedBollo]);
  });

  it.each([
    [
      'a day that does not exist',
      { ...bollo, scadenza: '2027-02-30' },
      'Scadenza Bollo: La data non è valida.'
    ],
    [
      'a date of another type',
      { ...bollo, scadenza: 20270131 },
      'Scadenza Bollo: La data non è valida.'
    ],
    [
      'an unknown type',
      { ...bollo, tipo: 'Multa' },
      'Scadenza Multa: Il tipo deve essere Bollo o Assicurazione.'
    ],
    ['a duplicate type', insurance, 'Scadenza Assicurazione: tipo doppio.'],
    [
      'an identifier the app would not show',
      { ...bollo, _id: 'due-1' },
      'Scadenza Bollo: identificativo non valido.'
    ],
    ['no record', null, 'Scadenza n. 2: Il tipo deve essere']
  ])('refuses the whole file for %s', async (_, wrong, expected) => {
    dueDatesDb.docs = [savedBollo];
    drive.add({ ...backupWithDueDates, dueDates: [insurance, wrong] });
    open();
    tap('Ripristina backup');
    expect(await question()).toContain(expected);
    expect(dueDatesDb.docs).toEqual([savedBollo]);
    expect(maintenanceDb.docs).toHaveLength(2);
  });

  it.each(['due dates', 'Manual km'])(
    'puts everything back when the write of the %s fails',
    async (failing) => {
      dueDatesDb.docs = [savedBollo];
      notesDb.docs = [note];
      (failing === 'due dates' ? dueDatesDb : kmDb).failedWrites = 1;
      drive.add(backupWithDueDates);
      expect((await restore()).outcome).toMatch(
        /i dati del telefono non sono cambiati/
      );
      expect(dueDatesDb.docs).toEqual([bollo]);
      expect(notesDb.docs).toEqual([note]);
      expect(maintenanceDb.docs).toEqual([maintenance]);
      expect(kmDb.docs).toMatchObject([manualKm]);
    }
  );
});

describe('Deleting', () => {
  it('removes every backup file after a confirmation', async () => {
    drive.add(savedBackup);
    drive.add('{ broken', '2026-10-01T10:00:00.000Z');
    open();
    tap('Elimina backup');
    expect(await question()).toMatch(/per sempre: 2 file.*1 dic 2026/);
    expect(drive.files).toHaveLength(2);
    tap('Elimina');
    expect(await message()).toMatch(/Backup eliminato/);
    expect(drive.files).toEqual([]);
    expect(maintenanceDb.docs).toHaveLength(2);
    expect(kmDb.docs).toHaveLength(1);
    expect(screen.queryByText(/Ultimo backup/)).toBeNull();
  });

  it('keeps the backup when the user refuses', async () => {
    drive.add(savedBackup);
    open();
    tap('Elimina backup');
    await question();
    tap('Annulla');
    await settled();
    expect(drive.files).toHaveLength(1);
  });

  it('deletes only the files that the user confirmed', async () => {
    drive.add(savedBackup);
    drive.add(savedBackup, '2026-10-01T10:00:00.000Z');
    open();
    tap('Elimina backup');
    await question();
    // Meanwhile another phone deletes one file and saves a new one.
    drive.files.shift();
    drive.files.push({ id: 'file-new', modifiedTime: 'later', content: '{}' });
    tap('Elimina');
    expect(await message()).toMatch(/Backup eliminato/);
    expect(drive.files.map(({ id }) => id)).toEqual(['file-new']);
  });

  it('says when there is nothing to delete', async () => {
    open();
    tap('Elimina backup');
    expect(await message()).toMatch(/Nessun backup/);
  });

  it('leaves the cloud backup when all the phone data goes', async () => {
    drive.add(savedBackup);
    notesDb.docs = [note];
    dueDatesDb.docs = [bollo];
    render(<DeleteAllItem />);
    tap('Cancella');
    const text = await question();
    expect(text).toMatch(/un backup su cloud, resta/);
    expect(text).toMatch(/manutenzioni, il KM manuale, le note e le scadenze/);
    tap('OK');
    expect(await message()).toMatch(/successo/);
    expect(maintenanceDb.docs).toEqual([]);
    expect(kmDb.docs).toEqual([]);
    expect(notesDb.docs).toEqual([]);
    expect(dueDatesDb.docs).toEqual([]);
    expect(drive.files).toHaveLength(1);
  });
});

describe('Disconnecting', () => {
  it('keeps the backup and asks for the account again', async () => {
    open();
    expect(screen.queryByText('Scollega account')).toBeNull();
    tap('Salva backup');
    await message();
    expect(screen.getByText('Account: marta@example.com')).toBeVisible();

    tap('Scollega account');
    expect(await message()).toMatch(/Il backup resta/);
    expect(screen.queryByText(/marta@example.com/)).toBeNull();
    expect(screen.queryByText(/Ultimo backup/)).toBeNull();
    expect(drive.files).toHaveLength(1);

    access.answers = ['luca'];
    tap('Ripristina backup');
    await question();
    expect(access.requests[1]).toMatchObject({ chooseAccount: true });
    expect(access.requests[1].account).toBeUndefined();
    expect(screen.getByText('Account: luca@example.com')).toBeVisible();
  });
});

describe('Access to Drive', () => {
  it('asks for the token once and chooses the account only once', async () => {
    const { unmount } = open();
    tap('Salva backup');
    await message();
    expect(access.requests).toEqual([
      expect.objectContaining({ chooseAccount: true })
    ]);

    // Like closing and opening the app again: the token is gone.
    unmount();
    open();
    tap('Salva backup');
    await question();
    expect(access.requests).toHaveLength(2);
    expect(access.requests[1]).toMatchObject({
      chooseAccount: false,
      account: 'marta@example.com'
    });
  });

  it('never stores the token', async () => {
    access.answers = ['secret-token'];
    drive.accountHidden = true;
    open();
    tap('Salva backup');
    await message();
    expect(JSON.stringify(localStorage)).not.toContain('secret-token');
  });

  it('shows nothing when the user closes the Google window', async () => {
    access.answers = [new CancelledError()];
    open();
    tap('Salva backup');
    await settled();
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(drive.files).toEqual([]);
  });

  it('shows why the access failed', async () => {
    access.answers = [new CloudBackupError('Permesso negato.')];
    open();
    tap('Salva backup');
    expect(await message()).toBe('Permesso negato.');
  });

  it('asks for a new token when the old one expired', async () => {
    drive.add(savedBackup);
    open();
    tap('Salva backup');
    await question();
    drive.validTokens.clear();
    access.answers = ['marta:fresh'];
    tap('Sostituisci');
    expect(await message()).toBe(
      'Backup salvato: 1 manutenzione, 0 note e 0 scadenze.'
    );
    expect(access.requests[1]).toMatchObject({ rejectedToken: 'marta' });
  });

  it('retries an expired token only once', async () => {
    drive.validTokens.add = () => drive.validTokens;
    open();
    tap('Salva backup');
    expect(await message()).toMatch(/non ha accettato l'accesso/);
    expect(access.requests).toHaveLength(2);
  });

  it('says when there is no connection', async () => {
    drive.offline = true;
    open();
    tap('Salva backup');
    expect(await message()).toMatch(/Connessione assente/);
  });

  it('stops waiting when Drive does not answer', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    drive.silent = true;
    open();
    tap('Salva backup');
    await vi.advanceTimersByTimeAsync(30_000);
    expect(await message()).toMatch(/non risponde/);
    await settled();
  });

  it('stops when the new token belongs to another account', async () => {
    drive.add(savedBackup);
    open();
    tap('Elimina backup');
    await question();
    drive.validTokens.clear();
    access.answers = ['luca'];
    tap('Elimina');
    expect(await message()).toMatch(/L'account Google è cambiato/);
    expect(drive.files).toHaveLength(1);
    expect(screen.getByText('Account: luca@example.com')).toBeVisible();
  });

  it('says when Drive is full', async () => {
    drive.full = true;
    open();
    tap('Salva backup');
    expect(await message()).toMatch(/Google Drive è pieno/);
    expect(screen.queryByText(/Ultimo backup/)).toBeNull();
  });
});
