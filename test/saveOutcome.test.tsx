import { ReactNode } from 'react';
import { RouteComponentProps } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, waitFor } from '@testing-library/react';
import NewMaintenance from '../src/pages/NewMaintenance';
import NewManualKmPage from '../src/pages/NewManualKmPage';
import UpdateMaintenance from '../src/pages/UpdateMaitenance';

type Doc = { _id: string; _rev?: string; km?: number };

// Like PouchDB: a saved document needs its latest revision to be replaced.
class FakeDb {
  docs = new Map<string, Doc>();
  full = false;

  get = async (id: string) => {
    const doc = this.docs.get(id);
    if (!doc) throw new Error('missing');
    return doc;
  };
  put = async (doc: Doc) => {
    if (this.full) throw new Error('disk full');
    const saved = this.docs.get(doc._id);
    if (saved?._rev !== doc._rev) throw new Error('conflict');
    const rev = `${Number.parseInt(saved?._rev ?? '0') + 1}-x`;
    this.docs.set(doc._id, { ...doc, _rev: rev });
    return { ok: true, id: doc._id, rev };
  };
}

const state = vi.hoisted(() => ({
  db: null as unknown,
  toasts: [] as (string | undefined)[]
}));

vi.mock('../src/hooks/useDbContext', () => ({
  useMaintenanceDb: () => state.db,
  useKilometersDb: () => state.db,
  useNotesDb: () => state.db,
  useDueDatesDb: () => state.db
}));
vi.mock('../src/components/Header', () => ({ Header: () => null }));
vi.mock('@ionic/react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@ionic/react')>()),
  IonPage: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  IonToast: ({ isOpen, color }: { isOpen: boolean; color?: string }) =>
    isOpen ? <output data-color={color} /> : null
}));

let db: FakeDb;
beforeEach(() => {
  db = new FakeDb();
  state.db = db;
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

const fill = async (container: HTMLElement, values: Record<string, string>) => {
  await waitFor(() => expect(container.querySelector('form')).not.toBeNull());
  for (const [name, value] of Object.entries(values)) {
    fireEvent(
      container.querySelector(`ion-input[name="${name}"]`)!,
      new CustomEvent('ionInput', { detail: { value } })
    );
  }
};
const save = async (container: HTMLElement) => {
  await act(async () => {
    fireEvent.submit(container.querySelector('form')!);
    await new Promise((resolve) => setTimeout(resolve, 50));
  });
  return [...container.querySelectorAll('output')].map(
    (toast) => toast.dataset.color
  );
};

describe('New maintenance', () => {
  it('shows an error when the save fails', async () => {
    db.full = true;
    const { container } = render(<NewMaintenance />);
    await fill(container, { km: '100', costo: '10' });
    expect(await save(container)).toEqual(['danger']);
  });

  it('shows success after every save that works', async () => {
    const { container } = render(<NewMaintenance />);
    await fill(container, { km: '100', costo: '10' });
    expect(await save(container)).toEqual(['success']);
    expect(await save(container)).toEqual(['success']);
    expect(db.docs.size).toBe(2);
  });
});

describe('Edit maintenance', () => {
  const props = { match: { params: { id: 'mnt-1' } } } as RouteComponentProps<{
    id: string;
  }>;
  beforeEach(() =>
    db.put({
      _id: 'mnt-1',
      data: '10 mag 2025',
      km: 100,
      costo: 10,
      tipo: 'Gomme'
    } as Doc)
  );

  it('shows an error when the save fails', async () => {
    const { container } = render(<UpdateMaintenance {...props} />);
    await fill(container, { km: '200' });
    db.full = true;
    expect(await save(container)).toEqual(['danger']);
    expect(db.docs.get('mnt-1')?.km).toBe(100);
  });

  it('saves twice without leaving the page', async () => {
    const { container } = render(<UpdateMaintenance {...props} />);
    await fill(container, { km: '200' });
    expect(await save(container)).toEqual(['success']);
    await fill(container, { km: '300' });
    expect(await save(container)).toEqual(['success']);
    expect(db.docs.get('mnt-1')?.km).toBe(300);
  });
});

describe('Manual km', () => {
  it('shows an error when the save fails', async () => {
    db.full = true;
    const { container } = render(<NewManualKmPage />);
    await fill(container, { km: '100' });
    expect(await save(container)).toEqual(['danger']);
  });

  it('saves twice without leaving the page', async () => {
    const { container } = render(<NewManualKmPage />);
    await fill(container, { km: '100' });
    expect(await save(container)).toEqual(['success']);
    await fill(container, { km: '200' });
    expect(await save(container)).toEqual(['success']);
    expect(db.docs.get('manual-km')?.km).toBe(200);
  });
});
