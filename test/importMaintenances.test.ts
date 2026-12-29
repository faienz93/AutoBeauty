import { describe, expect, it, vi } from 'vitest';
import { CsvService } from '../src/services/csv/csvParser';
import {
  importMaintenances,
  readMaintenances
} from '../src/services/csv/importMaintenances';
import { Maintenance } from '../src/types/MaintenanceType';

const header = 'data|km|tipo|costo|note';
const csv = (...rows: string[]) => [header, ...rows].join('\n');

type Doc = { _id: string; _rev?: string; _deleted?: boolean };

class FakeDb {
  docs = new Map<string, Doc>();
  constructor(private rejectedKm?: number) {}

  async bulkDocs(docs: object[]): Promise<object[]> {
    return (docs as (Doc & Partial<Maintenance>)[]).map((doc) => {
      if (doc.km !== undefined && doc.km === this.rejectedKm)
        return { error: true, name: 'forbidden' };
      if (doc._deleted) this.docs.delete(doc._id);
      else this.docs.set(doc._id, doc);
      return { ok: true, id: doc._id, rev: '1-a' };
    });
  }
}

describe('readMaintenances', () => {
  it('reads Italian numbers, dates and types', () => {
    expect(
      readMaintenances(csv('10/05/2025|83.938|GOMME|1.234,56|quattro'))
    ).toEqual([
      {
        _id: expect.stringMatching(/^mnt-/),
        data: '10 mag 2025',
        km: 83938,
        tipo: 'Gomme',
        costo: 1234.56,
        note: 'quattro'
      }
    ]);
  });

  it.each([',', ';', '\t', '|'])(
    'reads files separated by "%s"',
    (delimiter) => {
      const text =
        ['data', 'km', 'tipo', 'costo', 'note'].join(delimiter) +
        '\r\n' +
        ['10 mag 2025', '100', 'Gomme', '"45,50"', 'x'].join(delimiter) +
        '\r\n';
      expect(readMaintenances(text)).toMatchObject([{ km: 100, costo: 45.5 }]);
    }
  );

  it('reads a blank cost as 0 and accepts a file without notes', () => {
    expect(
      readMaintenances('data|km|tipo|costo\n10 mag 2025|100|Gomme|')
    ).toMatchObject([{ costo: 0, note: '' }]);
  });

  it('names the first three errors, counting blank rows, and says how many more there are', () => {
    const text = csv(
      '10 mag 2025|100|Gomme|10|',
      '',
      '45/13/2025|100|Gomme|10|',
      '10 mag 2025|0|Freni|10|',
      '10 mag 2025|||x|'
    );
    expect(() => readMaintenances(text)).toThrow(
      [
        'Nessuna riga importata.',
        'Riga 4: La data non è valida.',
        'Riga 5: I KM devono essere almeno 1.',
        'Riga 5: Il tipo deve essere Tagliando, Gomme, Revisione.',
        'Altri 3 errori.'
      ].join('\n')
    );
  });

  it('refuses a cost split in two by an unquoted comma', () => {
    expect(() =>
      readMaintenances('data,km,tipo,costo,note\n10 mag 2025,100,Gomme,45,50,x')
    ).toThrow('Riga 2: troppe colonne.');
  });

  it.each([
    ['', 'Colonne mancanti: data, km, tipo, costo.'],
    ['data|km|tipo\n10 mag 2025|100|Gomme', 'Colonne mancanti: costo.'],
    [header + '\n\n', 'Il file non contiene manutenzioni.'],
    [csv('10 mag 2025|100|Gomme|10|"aperta'), 'Riga 2: virgolette non valide.']
  ])('explains why it refuses %j', (text, message) => {
    expect(() => readMaintenances(text)).toThrow(message);
  });
});

describe('importMaintenances', () => {
  it('saves nothing when one row is wrong', async () => {
    const db = new FakeDb();
    await expect(
      importMaintenances(
        csv('10 mag 2025|100|Gomme|10|', '10 mag 2025|100|Freni|10|'),
        db
      )
    ).rejects.toThrow('Riga 3');
    expect(db.docs.size).toBe(0);
  });

  it('removes the rows just added when the database rejects one', async () => {
    const db = new FakeDb(200);
    await expect(
      importMaintenances(
        csv('10 mag 2025|100|Gomme|10|', '10 mag 2025|200|Gomme|10|'),
        db
      )
    ).rejects.toThrow('Nessuna riga importata');
    expect(db.docs.size).toBe(0);
  });

  it('says to check the list when the rows just added cannot be removed', async () => {
    const db = new FakeDb(200);
    const bulkDocs = db.bulkDocs.bind(db);
    vi.spyOn(db, 'bulkDocs')
      .mockImplementationOnce(bulkDocs)
      .mockRejectedValueOnce(new Error('database closed'));
    await expect(
      importMaintenances(
        csv('10 mag 2025|100|Gomme|10|', '10 mag 2025|200|Gomme|10|'),
        db
      )
    ).rejects.toThrow('controlla la Lista');
  });

  it('imports a file exported by the app with the same data', async () => {
    const history: Maintenance[] = [
      {
        data: '10 mag 2025',
        km: 83938.5,
        tipo: 'Gomme',
        costo: 1234.56,
        note: 'con | barra, virgola e "virgolette"\ne due righe'
      },
      { data: '21 ago 2019', km: 62000, tipo: 'Tagliando', costo: 0, note: '' },
      {
        data: '1 set 2020',
        km: 1500,
        tipo: 'Revisione',
        costo: 45.5,
        note: 'à'
      }
    ];
    const db = new FakeDb();
    await importMaintenances(
      new CsvService<Maintenance>().exportCsv(history, [
        'data',
        'km',
        'tipo',
        'costo',
        'note'
      ]),
      db
    );
    expect([...db.docs.values()]).toEqual(
      history.map((maintenance) => ({
        _id: expect.any(String),
        ...maintenance
      }))
    );
  });
});
