import { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import ExportItem from '../src/components/ExportItem';
import ImportItem from '../src/components/ImportItem';

type Doc = { _id: string; _rev?: string; [field: string]: unknown };

class FakeDb {
  broken = false;
  constructor(public docs: Doc[] = []) {}

  get = async (id: string) => {
    if (this.broken) throw new Error('database closed');
    const doc = this.docs.find((saved) => saved._id === id);
    if (!doc) throw Object.assign(new Error('missing'), { status: 404 });
    return doc;
  };
  put = async (doc: Doc) => {
    this.docs = [...this.docs.filter(({ _id }) => _id !== doc._id), doc];
  };
  bulkDocs = async (docs: Doc[]) => {
    this.docs = [...this.docs, ...docs];
    return docs.map(({ _id }) => ({ ok: true, id: _id, rev: '1-a' }));
  };
  allDocs = async () => ({
    rows: this.docs.map((doc) => ({ id: doc._id, doc }))
  });
}

const state = vi.hoisted(() => ({
  maintenanceDb: null as unknown,
  kmDb: null as unknown
}));

vi.mock('../src/hooks/useDbContext', () => ({
  useMaintenanceDb: () => state.maintenanceDb,
  useKilometersDb: () => state.kmDb
}));

type AlertButton = string | { text: string; handler?: () => void };
vi.mock('@ionic/react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@ionic/react')>()),
  IonButton: (props: { children: ReactNode; onClick: () => void }) => (
    <button onClick={props.onClick}>{props.children}</button>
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
          const choose = () => {
            handler?.();
            props.onDidDismiss();
          };
          return (
            <button key={text} onClick={choose}>
              {text}
            </button>
          );
        })}
      </div>
    ),
  IonToast: ({ isOpen, message }: { isOpen: boolean; message?: string }) =>
    isOpen ? <output>{message}</output> : null
}));

const phoneKm = { _id: 'manual-km', _rev: '1-b', data: '9 mag 2025', km: 150 };
const maintenanceRow = '10 mag 2025|100|Gomme|45.5|Quattro stagioni';
const kmRow = '11 mag 2025|200|KM manuale||';
const csv = (...rows: string[]) =>
  ['data|km|tipo|costo|note', ...rows].join('\n');

let maintenanceDb: FakeDb;
let kmDb: FakeDb;
beforeEach(() => {
  state.maintenanceDb = maintenanceDb = new FakeDb();
  state.kmDb = kmDb = new FakeDb([phoneKm]);
});

const importFile = (text: string) => {
  const { container } = render(<ImportItem />);
  const file = Object.assign(new File([], 'backup.csv'), {
    text: async () => text
  });
  fireEvent.change(container.querySelector('input[type="file"]')!, {
    target: { files: [file] }
  });
  fireEvent.click(screen.getByText('Aggiungi a Db'));
};
const imported = () => screen.findByText('File salvato con successo!');

describe('CSV import', () => {
  it('saves the Manual km without asking when the phone has none', async () => {
    kmDb.docs = [];
    importFile(csv(maintenanceRow, kmRow));
    await imported();
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(maintenanceDb.docs).toHaveLength(1);
    expect(kmDb.docs).toEqual([
      { _id: 'manual-km', data: '11 mag 2025', km: 200 }
    ]);
  });

  it('shows both values and changes nothing before the user chooses', async () => {
    importFile(csv(maintenanceRow, kmRow));
    const alert = await screen.findByRole('alertdialog');
    expect(alert.textContent).toContain('Sul telefono: 150 km del 9 mag 2025.');
    expect(alert.textContent).toContain('Nel file: 200 km del 11 mag 2025.');
    expect(maintenanceDb.docs).toHaveLength(0);
    expect(kmDb.docs).toEqual([phoneKm]);
  });

  it.each([
    ['Quello del telefono', 150],
    ['Quello del file', 200]
  ])('adds the Maintenances and keeps "%s"', async (choice, km) => {
    importFile(csv(maintenanceRow, kmRow));
    fireEvent.click(await screen.findByText(choice));
    await imported();
    expect(maintenanceDb.docs).toHaveLength(1);
    expect(kmDb.docs).toMatchObject([{ km }]);
  });

  it('leaves the Manual km alone when the file has none', async () => {
    importFile(csv(maintenanceRow));
    await imported();
    expect(kmDb.docs).toEqual([phoneKm]);
  });
});

describe('CSV export', () => {
  let exported: Blob | undefined;
  beforeEach(() => {
    exported = undefined;
    window.URL.createObjectURL = (blob) => {
      exported = blob as Blob;
      return '#';
    };
    window.URL.revokeObjectURL = () => {};
  });
  const read = (blob: Blob) =>
    new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.readAsText(blob);
    });

  it('writes the Maintenances and the Manual km', async () => {
    maintenanceDb.docs = [
      {
        _id: 'mnt-1',
        data: '10 mag 2025',
        km: 100,
        tipo: 'Gomme',
        costo: 45.5,
        note: 'Quattro stagioni'
      }
    ];
    render(<ExportItem />);
    fireEvent.click(screen.getByText('Esporta', { selector: 'button' }));
    await screen.findByText('File salvato correttamente');
    expect(await read(exported!)).toBe(
      csv(maintenanceRow, '9 mag 2025|150|KM manuale||').replace(/\n/g, '\r\n')
    );
  });

  it('fails instead of leaving the Manual km out when it cannot be read', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    kmDb.broken = true;
    render(<ExportItem />);
    fireEvent.click(screen.getByText('Esporta', { selector: 'button' }));
    await waitFor(() => screen.getByText("Errore durante l'operazione."));
    expect(exported).toBeUndefined();
  });
});
