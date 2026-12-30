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

vi.mock('@ionic/react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@ionic/react')>()),
  IonButton: (props: { children: ReactNode; onClick: () => void }) => (
    <button onClick={props.onClick}>{props.children}</button>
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
  it('saves the Maintenances and a more recent Manual km', async () => {
    importFile(csv(maintenanceRow, kmRow));
    await imported();
    expect(maintenanceDb.docs).toHaveLength(1);
    expect(kmDb.docs).toMatchObject([{ data: '11 mag 2025', km: 200 }]);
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
