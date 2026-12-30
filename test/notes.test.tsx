import { ReactNode } from 'react';
import { Link, MemoryRouter, Route } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor
} from '@testing-library/react';
import HomePage from '../src/pages/HomePage';
import ListCarMaintenance from '../src/pages/ListCarMaintenance';
import NewMaintenance from '../src/pages/NewMaintenance';
import UpdateNote from '../src/pages/UpdateNote';

type Doc = { _id: string; _rev?: string; [field: string]: unknown };

// Like PouchDB: a saved document needs its latest revision to be replaced or removed.
class FakeDb {
  docs: Doc[] = [];
  broken = false;

  private check(doc: Doc) {
    if (this.broken) throw new Error('disk full');
    if (this.docs.find(({ _id }) => _id === doc._id)?._rev !== doc._rev) {
      throw new Error('conflict');
    }
  }
  get = async (id: string) => {
    const doc = this.docs.find(({ _id }) => _id === id);
    if (!doc) throw Object.assign(new Error('missing'), { status: 404 });
    return doc;
  };
  allDocs = async () => {
    if (this.broken) throw new Error('disk error');
    return { rows: this.docs.map((doc) => ({ id: doc._id, doc })) };
  };
  put = async (doc: Doc) => {
    this.check(doc);
    const rev = `${Number.parseInt(doc._rev ?? '0') + 1}-x`;
    const others = this.docs.filter(({ _id }) => _id !== doc._id);
    this.docs = [...others, { ...doc, _rev: rev }];
    return { ok: true, id: doc._id, rev };
  };
  remove = async (doc: Doc) => {
    this.check(doc);
    this.docs = this.docs.filter(({ _id }) => _id !== doc._id);
    return { ok: true, id: doc._id, rev: 'x' };
  };
}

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

type AlertProps = {
  isOpen: boolean;
  message: string;
  buttons: { text: string; role?: string; handler?: () => void }[];
  onDidDismiss: (event: { detail: { role?: string } }) => void;
};
type ButtonProps = {
  children: ReactNode;
  type?: 'submit';
  disabled?: boolean;
  'aria-label'?: string;
  onClick?: (event: unknown) => void;
};
vi.mock('@ionic/react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@ionic/react')>()),
  IonPage: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  IonButton: ({ children, type, disabled, onClick, ...rest }: ButtonProps) => (
    <button
      type={type ?? 'button'}
      disabled={disabled}
      onClick={onClick}
      aria-label={rest['aria-label']}
    >
      {children}
    </button>
  ),
  IonAlert: ({ isOpen, message, buttons, onDidDismiss }: AlertProps) =>
    isOpen && (
      <div role="alertdialog">
        <p>{message}</p>
        {buttons.map(({ text, role, handler }) => (
          <button
            key={text}
            onClick={() => {
              handler?.();
              onDidDismiss({ detail: { role } });
            }}
          >
            {text}
          </button>
        ))}
      </div>
    ),
  IonToast: ({ isOpen, message }: { isOpen: boolean; message?: string }) =>
    isOpen ? <output>{message}</output> : null
}));

const note = (id: string, testo: string, modificato: string) => ({
  _id: `note-${id}`,
  _rev: '1-x',
  testo,
  modificato
});
const maintenance = {
  _id: 'mnt-1',
  _rev: '1-x',
  data: '10 nov 2026',
  km: 100,
  costo: 45,
  tipo: 'Gomme',
  note: 'Quattro stagioni'
};
const older = note('a', 'Ruotino a 4,2 bar', '2026-11-02T09:30:00.000Z');
const newer = note(
  'b',
  'Rumore a freddo\nSentire Paolo',
  '2026-12-05T08:00:00.000Z'
);

let maintenanceDb: FakeDb;
let notesDb: FakeDb;
beforeEach(() => {
  state.maintenanceDb = maintenanceDb = new FakeDb();
  state.kmDb = new FakeDb();
  state.notesDb = notesDb = new FakeDb();
  state.dueDatesDb = new FakeDb();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

const open = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Route
        render={({ history }) => (
          <a onClick={() => history.goBack()}>Indietro</a>
        )}
      />
      <Link to="/home">Vai a Home</Link>
      <Link to="/list">Vai a Lista</Link>
      <Route path="/home" exact component={HomePage} />
      <Route path="/list" exact component={ListCarMaintenance} />
      <Route path="/newItem" exact component={NewMaintenance} />
      <Route path="/newItem/note/:id" exact component={UpdateNote} />
    </MemoryRouter>
  );
const tap = (name: string) =>
  fireEvent.click(screen.getByRole('button', { name }));
const goTo = (name: string) => fireEvent.click(screen.getByText(name));
const textField = () =>
  waitFor(() => {
    const field = document.querySelector('ion-textarea[name="testo"]');
    expect(field).not.toBeNull();
    return field as HTMLIonTextareaElement;
  });
const write = async (value: string) =>
  fireEvent(
    await textField(),
    new CustomEvent('ionInput', { detail: { value } })
  );
const choose = (kind: 'manutenzione' | 'nota') =>
  fireEvent(
    document.querySelector('ion-segment')!,
    new CustomEvent('ionChange', { detail: { value: kind } })
  );
const openNewNote = () => {
  open('/newItem');
  choose('nota');
};
const save = async () => {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Salva' }));
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
};
const message = async () => (await screen.findByRole('status')).textContent;
const question = async () =>
  (await screen.findByRole('alertdialog')).textContent;
/** Every visible row or card with one of these texts, from top to bottom. */
const order = (...texts: string[]) =>
  texts
    .map((text) => ({
      text,
      at: document.body.textContent!.indexOf(text)
    }))
    .filter(({ at }) => at >= 0)
    .sort((a, b) => a.at - b.at)
    .map(({ text }) => text);

describe('Writing a Note', () => {
  it('saves the text as it is, with the date, and empties the field', async () => {
    openNewNote();
    await write('Pressione:\n  2,3 bar');
    await save();
    expect(await message()).toBe('Nota salvata.');
    expect(notesDb.docs).toEqual([
      {
        _id: expect.stringMatching(/^note-/),
        _rev: '1-x',
        testo: 'Pressione:\n  2,3 bar',
        modificato: expect.any(String)
      }
    ]);
    const { modificato } = notesDb.docs[0];
    expect(Date.now() - Date.parse(modificato as string)).toBeLessThan(5000);
    expect((await textField()).value).toBe('');
  });

  it.each([
    ['', 'Scrivi il testo della nota'],
    ['  \n ', 'Scrivi il testo della nota'],
    ['a'.repeat(2001), 'La nota non può superare i 2.000 caratteri']
  ])('refuses a wrong text', async (text, expected) => {
    openNewNote();
    await write(text);
    await save();
    expect(await screen.findByText(expected)).toBeInTheDocument();
    expect(notesDb.docs).toEqual([]);
  });

  it('accepts 2,000 characters', async () => {
    openNewNote();
    await write('a'.repeat(2000));
    await save();
    expect(notesDb.docs).toHaveLength(1);
  });

  it('keeps the text when the save fails', async () => {
    notesDb.broken = true;
    openNewNote();
    await write('Bollo a marzo');
    await save();
    expect(await message()).toMatch(/Nota non salvata/);
    expect((await textField()).value).toBe('Bollo a marzo');
    notesDb.broken = false;
    await save();
    expect(notesDb.docs).toMatchObject([{ testo: 'Bollo a marzo' }]);
  });
});

describe('Leaving with unsaved text', () => {
  it('asks first, and stays with the text', async () => {
    openNewNote();
    await write('Bollo a marzo');
    goTo('Vai a Home');
    expect(await question()).toMatch(/non è salvat/);
    tap('Continua a scrivere');
    expect((await textField()).value).toBe('Bollo a marzo');
    goTo('Vai a Home');
    expect(await question()).toMatch(/non è salvat/);
  });

  it('asks also when the user went back to the Maintenance form', async () => {
    openNewNote();
    await write('Bollo a marzo');
    choose('manutenzione');
    goTo('Vai a Home');
    // Ionic moves the alert out of the hidden form, the mock does not.
    expect(
      await screen.findByRole('alertdialog', { hidden: true })
    ).toHaveTextContent(/non è salvat/);
    fireEvent.click(screen.getByText('Continua a scrivere'));
    choose('nota');
    expect((await textField()).value).toBe('Bollo a marzo');
  });

  it('goes where the user wanted after a yes', async () => {
    openNewNote();
    await write('Bollo a marzo');
    goTo('Vai a Lista');
    await question();
    tap('Esci senza salvare');
    expect(await screen.findByText('Non ci sono Note')).toBeInTheDocument();
    expect(notesDb.docs).toEqual([]);
  });

  it('does not ask after a save or without a change', async () => {
    openNewNote();
    await write('Bollo a marzo');
    await save();
    goTo('Vai a Lista');
    expect(await screen.findByText('Bollo a marzo')).toBeInTheDocument();
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });
});

describe('Lista', () => {
  beforeEach(() => {
    notesDb.docs = [older, newer];
    maintenanceDb.docs = [maintenance];
  });

  it('shows Notes and Maintenances together, newest first', async () => {
    open('/list');
    await screen.findByText(/Rumore/);
    expect(order('Ruotino', 'Rumore', 'Quattro stagioni')).toEqual([
      'Rumore',
      'Quattro stagioni',
      'Ruotino'
    ]);
    expect(screen.getByText(/5 dic 2026/)).toBeInTheDocument();
  });

  it('filters by kind', async () => {
    open('/list');
    await screen.findByText(/Rumore/);
    fireEvent.click(screen.getByText('Note'));
    expect(order('Ruotino', 'Rumore', 'Quattro stagioni')).toEqual([
      'Rumore',
      'Ruotino'
    ]);
    fireEvent.click(screen.getByText('Manutenzioni'));
    expect(order('Ruotino', 'Rumore', 'Quattro stagioni')).toEqual([
      'Quattro stagioni'
    ]);
  });

  it('opens the full text in place', async () => {
    open('/list');
    await screen.findByText(/Rumore/);
    const row = screen.getByRole('button', { name: /Rumore/ });
    expect(row).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(row);
    expect(row).toHaveAttribute('aria-expanded', 'true');
  });

  it('shows text that looks like HTML as text', async () => {
    notesDb.docs = [{ ...older, testo: '<img src=x onerror=alert(1)>' }];
    open('/list');
    expect(
      await screen.findByText('<img src=x onerror=alert(1)>')
    ).toBeInTheDocument();
    expect(document.querySelector('img[src="x"]')).toBeNull();
  });

  it('deletes a Note only after a confirmation', async () => {
    notesDb.docs = [older];
    open('/list');
    await screen.findByText(/Ruotino/);
    tap('Elimina nota');
    expect(await question()).toMatch(/eliminare questa nota/);
    tap('Non sono sicuro');
    expect(notesDb.docs).toHaveLength(1);
    tap('Elimina nota');
    await question();
    tap('OK');
    await waitFor(() => expect(screen.queryByText(/Ruotino/)).toBeNull());
    expect(notesDb.docs).toEqual([]);
    expect(maintenanceDb.docs).toHaveLength(1);
  });

  it('says when a Note could not be deleted', async () => {
    notesDb.docs = [older];
    open('/list');
    await screen.findByText(/Ruotino/);
    notesDb.broken = true;
    tap('Elimina nota');
    await question();
    tap('OK');
    expect(await message()).toMatch(/Nota non eliminata/);
    expect(screen.getByText(/Ruotino/)).toBeInTheDocument();
  });

  it('says how to add the first Note', async () => {
    notesDb.docs = [];
    open('/list');
    await screen.findByText(/Quattro stagioni/);
    expect(screen.queryByText('Non ci sono Note')).toBeNull();
    fireEvent.click(screen.getByText('Note'));
    expect(screen.getByText('Non ci sono Note')).toBeInTheDocument();
    expect(screen.getByText(/Tocca Aggiungi/)).toBeInTheDocument();
  });

  it('still shows the Maintenances when the Notes cannot be read', async () => {
    notesDb.broken = true;
    open('/list');
    expect(await screen.findByText('Quattro stagioni')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Note'));
    expect(screen.getByText('Note non disponibili')).toBeInTheDocument();
    expect(screen.queryByText('Non ci sono Note')).toBeNull();
  });
});

describe('Changing a Note', () => {
  it('opens from Lista with its text and saves twice', async () => {
    notesDb.docs = [older];
    open('/list');
    await screen.findByText(/Ruotino/);
    tap('Modifica nota');
    expect((await textField()).value).toBe('Ruotino a 4,2 bar');
    expect(screen.getByText(/2 nov 2026/)).toBeInTheDocument();
    await write('Ruotino a 4,5 bar');
    await save();
    expect(await message()).toBe('Nota salvata.');
    await write('Ruotino a 4,6 bar');
    await save();
    expect(notesDb.docs).toMatchObject([
      { _id: older._id, testo: 'Ruotino a 4,6 bar' }
    ]);
    expect(notesDb.docs[0].modificato).not.toBe(older.modificato);
  });

  it('keeps the new text when the save fails', async () => {
    notesDb.docs = [older];
    open('/newItem/note/note-a');
    await write('Ruotino bucato');
    notesDb.broken = true;
    await save();
    expect(await message()).toMatch(/Nota non salvata/);
    expect((await textField()).value).toBe('Ruotino bucato');
    expect(notesDb.docs).toEqual([older]);
  });

  it('says when the Note is not there any more', async () => {
    open('/newItem/note/note-gone');
    expect(await screen.findByText('Nota non trovata')).toBeInTheDocument();
  });
});

describe('Home', () => {
  it('shows the last changed Note above the status cards', async () => {
    notesDb.docs = [older, newer];
    maintenanceDb.docs = [maintenance];
    open('/home');
    await screen.findByText('Ultima nota');
    expect(order('Quattro stagioni', 'Ultima nota', 'Ruotino')).toEqual([
      'Ultima nota',
      'Quattro stagioni'
    ]);
    expect(screen.getByText(/Rumore a freddo/)).toBeInTheDocument();
  });

  it('opens Lista with only the Notes', async () => {
    notesDb.docs = [newer];
    maintenanceDb.docs = [maintenance];
    open('/home');
    fireEvent.click(await screen.findByText(/Vedi tutte/));
    await screen.findByText(/Rumore/);
    expect(screen.queryByText('Quattro stagioni')).toBeNull();
  });

  it('keeps the filter chosen after that when the user comes back to Lista', async () => {
    notesDb.docs = [newer];
    maintenanceDb.docs = [maintenance];
    open('/home');
    fireEvent.click(await screen.findByText(/Vedi tutte/));
    await screen.findByText(/Rumore/);
    tap('Modifica nota');
    await textField();
    fireEvent.click(screen.getByText('Indietro'));
    expect(await screen.findByText('Quattro stagioni')).toBeInTheDocument();
  });

  it('shows no card without Notes, and the alerts when they cannot be read', async () => {
    notesDb.broken = true;
    maintenanceDb.docs = [maintenance];
    open('/home');
    expect(await screen.findByText(/Quattro stagioni/)).toBeInTheDocument();
    expect(screen.queryByText('Ultima nota')).toBeNull();
  });
});
