import { ReactNode } from 'react';
import { DefaultIonLifeCycleContext, IonLifeCycleContext } from '@ionic/react';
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
import NewMaintenance from '../src/pages/NewMaintenance';
import UpdateDueDate from '../src/pages/UpdateDueDate';
import { isDueDateNear } from '../src/utils/business';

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
  onClick?: (event: unknown) => void;
};
vi.mock('@ionic/react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@ionic/react')>()),
  IonPage: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  IonButton: ({ children, type, disabled, onClick }: ButtonProps) => (
    <button type={type ?? 'button'} disabled={disabled} onClick={onClick}>
      {children}
    </button>
  ),
  // The real one shows its content only after a tap on its trigger.
  IonPopover: (props: { trigger: string; children: ReactNode }) => (
    <div data-trigger={props.trigger}>{props.children}</div>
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

const bollo = {
  _id: 'due-bollo',
  _rev: '1-x',
  tipo: 'Bollo',
  scadenza: '2027-01-31'
};
const insurance = {
  _id: 'due-assicurazione',
  _rev: '1-x',
  tipo: 'Assicurazione',
  scadenza: '2027-06-15'
};

let maintenanceDb: FakeDb;
let dueDatesDb: FakeDb;
beforeEach(() => {
  state.maintenanceDb = maintenanceDb = new FakeDb();
  state.kmDb = new FakeDb();
  state.notesDb = new FakeDb();
  state.dueDatesDb = dueDatesDb = new FakeDb();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const open = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Link to="/home">Vai a Home</Link>
      <Route path="/home" exact component={HomePage} />
      <Route path="/newItem" exact component={NewMaintenance} />
      <Route path="/newItem/dueDate/:id" exact component={UpdateDueDate} />
    </MemoryRouter>
  );
const tap = (name: string) =>
  fireEvent.click(screen.getByRole('button', { name }));
const dateField = (name = 'scadenza') =>
  document.querySelector(`ion-input[name="${name}"]`) as HTMLIonInputElement;
/** Picks a day in the calendar that a tap on the field opens. */
const pick = (day: string, name?: string) =>
  fireEvent(
    document.querySelector(
      `[data-trigger="${dateField(name).id}"] ion-datetime`
    )!,
    new CustomEvent('ionChange', { detail: { value: `${day}T10:00:00` } })
  );
const chooseType = (value: string) =>
  fireEvent(
    document.querySelector('ion-select[name="tipoScadenza"]')!,
    new CustomEvent('ionChange', { detail: { value } })
  );
const settle = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
const openNewDueDate = async () => {
  open('/newItem');
  fireEvent(
    document.querySelector('ion-segment')!,
    new CustomEvent('ionChange', { detail: { value: 'scadenza' } })
  );
  await settle();
};
const save = async () => {
  tap('Salva');
  await settle();
};
const message = async () => (await screen.findByRole('status')).textContent;
const question = async () =>
  (await screen.findByRole('alertdialog')).textContent;

describe('When a due date needs attention', () => {
  it.each([
    ['31 days before', '2026-12-31', false],
    ['30 days before', '2027-01-01', true],
    ['on the day', '2027-01-31', true],
    ['the day after', '2027-02-01', true]
  ])('%s', (_, today, expected) => {
    for (const time of ['00:01', '23:59']) {
      const now = new Date(`${today}T${time}:00`);
      expect(isDueDateNear('2027-01-31', now)).toBe(expected);
    }
  });

  it('counts whole days across the change to summer time', () => {
    const now = new Date('2027-03-15T23:59:00');
    expect(isDueDateNear('2027-04-14', now)).toBe(true);
    expect(isDueDateNear('2027-04-15', now)).toBe(false);
  });
});

describe('Writing a due date', () => {
  it('saves the type and the day', async () => {
    await openNewDueDate();
    pick('2027-01-31');
    expect(dateField().value).toBe('31 gen 2027');
    await save();
    expect(await message()).toBe('Scadenza salvata.');
    expect(dueDatesDb.docs).toEqual([bollo]);
  });

  it('accepts a day in the past', async () => {
    await openNewDueDate();
    chooseType('Assicurazione');
    pick('2020-02-29');
    await save();
    expect(dueDatesDb.docs).toMatchObject([
      { tipo: 'Assicurazione', scadenza: '2020-02-29' }
    ]);
  });

  it('asks for the date', async () => {
    await openNewDueDate();
    await save();
    expect(screen.getByText('La data è obbligatoria')).toBeInTheDocument();
    expect(dueDatesDb.docs).toEqual([]);
  });

  it('shows the saved date of the chosen type', async () => {
    dueDatesDb.docs = [bollo, insurance];
    await openNewDueDate();
    expect(dateField().value).toBe('31 gen 2027');
    chooseType('Assicurazione');
    await waitFor(() => expect(dateField().value).toBe('15 giu 2027'));
  });

  it('does not lend the date of a type to another', async () => {
    dueDatesDb.docs = [bollo];
    await openNewDueDate();
    chooseType('Assicurazione');
    await waitFor(() => expect(dateField().value).toBe(''));
  });

  it('does not move the changed date of a saved type to another', async () => {
    dueDatesDb.docs = [bollo];
    await openNewDueDate();
    pick('2028-01-31');
    chooseType('Assicurazione');
    await waitFor(() => expect(dateField().value).toBe(''));
  });

  it('keeps a date chosen before the type', async () => {
    await openNewDueDate();
    pick('2027-06-15');
    chooseType('Assicurazione');
    await save();
    expect(dueDatesDb.docs).toEqual([insurance]);
  });

  it('keeps one record for each type', async () => {
    await openNewDueDate();
    pick('2027-01-31');
    await save();
    pick('2028-01-31');
    await save();
    expect(dueDatesDb.docs).toEqual([
      { ...bollo, _rev: '2-x', scadenza: '2028-01-31' }
    ]);
  });

  it('keeps the date when the save fails', async () => {
    await openNewDueDate();
    pick('2027-01-31');
    dueDatesDb.broken = true;
    await save();
    expect(await message()).toMatch(/Scadenza non salvata/);
    expect(dateField().value).toBe('31 gen 2027');
    dueDatesDb.broken = false;
    await save();
    expect(dueDatesDb.docs).toEqual([bollo]);
  });

  it('has its own calendar, apart from the one of the Maintenance', async () => {
    await openNewDueDate();
    const maintenanceDate = dateField('data').value;
    pick('2027-01-31');
    expect(dateField('data').value).toBe(maintenanceDate);
    pick('2026-05-10', 'data');
    expect(dateField('data').value).toBe('10 mag 2026');
    expect(dateField().value).toBe('31 gen 2027');
  });

  it('lets the user choose the next years', async () => {
    await openNewDueDate();
    const calendar = document.querySelector<HTMLIonDatetimeElement>(
      `[data-trigger="${dateField().id}"] ion-datetime`
    )!;
    expect(Number(calendar.max)).toBeGreaterThan(new Date().getFullYear());
  });
});

describe('Coming back to the page', () => {
  // Ionic keeps the page alive behind the other tabs and only tells it when it leaves and enters.
  it('shows the due date of the card again, without what was not saved', async () => {
    dueDatesDb.docs = [bollo];
    const page = new DefaultIonLifeCycleContext();
    render(
      <IonLifeCycleContext.Provider value={page}>
        <MemoryRouter initialEntries={['/newItem/dueDate/due-bollo']}>
          <Route path="/newItem/dueDate/:id" component={UpdateDueDate} />
        </MemoryRouter>
      </IonLifeCycleContext.Provider>
    );
    await settle();
    chooseType('Assicurazione');
    pick('2030-01-01');
    act(() => page.ionViewWillLeave());
    act(() => page.ionViewWillEnter());
    await waitFor(() => expect(dateField().value).toBe('31 gen 2027'));
    tap('Elimina scadenza');
    expect(await question()).toMatch(/Bollo/);
  });
});

describe('Deleting a due date', () => {
  it('happens only after a confirmation', async () => {
    dueDatesDb.docs = [bollo, insurance];
    open('/newItem/dueDate/due-assicurazione');
    await waitFor(() => expect(dateField().value).toBe('15 giu 2027'));
    tap('Elimina scadenza');
    expect(await question()).toMatch(/Assicurazione/);
    tap('Non sono sicuro');
    expect(dueDatesDb.docs).toHaveLength(2);
    tap('Elimina scadenza');
    await question();
    tap('OK');
    expect(await message()).toBe('Scadenza eliminata.');
    expect(dueDatesDb.docs).toEqual([bollo]);
    expect(dateField().value).toBe('');
    expect(screen.queryByText('Elimina scadenza')).toBeNull();
  });

  it('says when it fails', async () => {
    dueDatesDb.docs = [bollo];
    open('/newItem/dueDate/due-bollo');
    await waitFor(() => expect(dateField().value).toBe('31 gen 2027'));
    dueDatesDb.broken = true;
    tap('Elimina scadenza');
    await question();
    tap('OK');
    expect(await message()).toMatch(/Scadenza non eliminata/);
    expect(dueDatesDb.docs).toEqual([bollo]);
  });
});

describe('Home', () => {
  const recent = {
    _id: 'mnt-1',
    _rev: '1-x',
    data: '10 nov 2026',
    km: 100,
    costo: 45,
    tipo: 'Gomme',
    note: 'Quattro stagioni'
  };
  const openHomeOn = async (day: string) => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(`${day}T12:00:00`) });
    open('/home');
    await settle();
  };
  const cards = () =>
    [...document.querySelectorAll('ion-card')].map((card) => card.textContent);

  it('shows the due dates below the Maintenances, with their status', async () => {
    maintenanceDb.docs = [recent];
    dueDatesDb.docs = [insurance, bollo];
    await openHomeOn('2027-01-10');
    expect(cards()).toEqual([
      expect.stringContaining('Gomme'),
      expect.stringMatching(/Bollo.*31 gen 2027.*Da fare/),
      expect.stringMatching(/Assicurazione.*15 giu 2027.*Tutto sotto controllo/)
    ]);
    expect(screen.getByText('Scadenza da controllare')).toBeInTheDocument();
    expect(screen.queryByText('Stato veicolo ottimale')).toBeNull();
  });

  it('shows them without Maintenances too', async () => {
    dueDatesDb.docs = [bollo];
    await openHomeOn('2027-02-10');
    expect(cards()).toEqual([expect.stringMatching(/Bollo.*Da fare/)]);
    expect(screen.getByText('Scadenza da controllare')).toBeInTheDocument();
  });

  it('gives no overall status without Maintenances when nothing is due', async () => {
    dueDatesDb.docs = [bollo];
    await openHomeOn('2026-12-01');
    expect(cards()).toEqual([
      expect.stringMatching(/Bollo.*Tutto sotto controllo/)
    ]);
    expect(screen.queryByText('Scadenza da controllare')).toBeNull();
    expect(screen.queryByText('Stato veicolo ottimale')).toBeNull();
  });

  it('puts a due Maintenance first in the overall status', async () => {
    maintenanceDb.docs = [
      { ...recent, tipo: 'Revisione', data: '10 nov 2020' }
    ];
    dueDatesDb.docs = [bollo];
    await openHomeOn('2027-01-31');
    expect(screen.getByText('Manutenzione necessaria')).toBeInTheDocument();
    expect(screen.queryByText('Scadenza da controllare')).toBeNull();
  });

  it('leaves the overall status alone when nothing is due', async () => {
    maintenanceDb.docs = [recent];
    dueDatesDb.docs = [insurance];
    await openHomeOn('2026-12-30');
    expect(screen.getByText('Stato veicolo ottimale')).toBeInTheDocument();
  });

  it('opens the form from a card', async () => {
    dueDatesDb.docs = [bollo, insurance];
    await openHomeOn('2027-01-10');
    fireEvent.click(screen.getByText('Assicurazione'));
    await waitFor(() => expect(dateField().value).toBe('15 giu 2027'));
  });

  it('still shows the alerts when the due dates cannot be read', async () => {
    maintenanceDb.docs = [recent];
    dueDatesDb.docs = [bollo];
    dueDatesDb.broken = true;
    await openHomeOn('2026-12-30');
    expect(cards()).toEqual([expect.stringContaining('Quattro stagioni')]);
  });
});
