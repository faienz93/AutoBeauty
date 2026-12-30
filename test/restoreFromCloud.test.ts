import { describe, expect, it } from 'vitest';
import {
  CloudData,
  EmptyCloudError,
  RollbackError,
  restoreFromCloud
} from '../src/services/cloudBackup/restoreFromCloud';

class FakeDb {
  deletions = 0;
  constructor(
    public docs: object[],
    private failures = 0,
    private failure: 'throw' | 'result' = 'throw'
  ) {}

  async deleteDatabase() {
    this.deletions++;
    this.docs = [];
  }

  async bulkDocs(docs: object[]): Promise<object[]> {
    if (this.failures > 0) {
      this.failures--;
      if (this.failure === 'throw') throw new Error('write failed');
      return docs.map(() => ({ error: true, name: 'conflict' }));
    }
    this.docs = docs;
    return docs.map(() => ({ ok: true }));
  }
}

const local: CloudData = {
  maintenances: [
    {
      _id: 'mnt-local',
      _rev: '1-a',
      data: '10 mag 2025',
      km: 100,
      costo: 10,
      tipo: 'Gomme'
    }
  ],
  km: { _id: 'manual-km', _rev: '1-b', data: '10 mag 2025', km: 100 },
  notes: [],
  dueDates: []
};
const cloud: CloudData = {
  maintenances: [
    {
      _id: 'mnt-cloud',
      data: '11 mag 2025',
      km: 200,
      costo: 20,
      tipo: 'Tagliando'
    }
  ],
  km: { _id: 'manual-km', data: '11 mag 2025', km: 200 },
  notes: null,
  dueDates: null
};

describe('restoreFromCloud', () => {
  it('keeps the local data when the cloud is empty', async () => {
    const maintenanceDb = new FakeDb(local.maintenances);
    const kmDb = new FakeDb([local.km!]);
    await expect(
      restoreFromCloud(
        { maintenances: [], km: null, notes: [], dueDates: [] },
        local,
        maintenanceDb,
        kmDb,
        new FakeDb([]),
        new FakeDb([])
      )
    ).rejects.toBeInstanceOf(EmptyCloudError);
    expect(maintenanceDb.deletions + kmDb.deletions).toBe(0);
  });

  it('replaces the local data with the cloud copy', async () => {
    const maintenanceDb = new FakeDb(local.maintenances);
    const kmDb = new FakeDb([local.km!]);
    await restoreFromCloud(
      cloud,
      local,
      maintenanceDb,
      kmDb,
      new FakeDb([]),
      new FakeDb([])
    );
    expect(maintenanceDb.docs).toEqual(cloud.maintenances);
    expect(kmDb.docs).toEqual([cloud.km]);
  });

  it('keeps the local km when the cloud has none', async () => {
    const kmDb = new FakeDb([local.km!]);
    await restoreFromCloud(
      { ...cloud, km: null },
      local,
      new FakeDb([]),
      kmDb,
      new FakeDb([]),
      new FakeDb([])
    );
    expect(kmDb.docs).toEqual([local.km]);
  });

  it.each(['throw', 'result'] as const)(
    'puts the local data back when a write fails (%s)',
    async (failure) => {
      const maintenanceDb = new FakeDb(local.maintenances);
      const kmDb = new FakeDb([local.km!], 1, failure);
      await expect(
        restoreFromCloud(
          cloud,
          local,
          maintenanceDb,
          kmDb,
          new FakeDb([]),
          new FakeDb([])
        )
      ).rejects.toThrow();
      expect(maintenanceDb.docs).toMatchObject([{ _id: 'mnt-local', km: 100 }]);
      expect(maintenanceDb.docs[0]).not.toHaveProperty('_rev');
      expect(kmDb.docs).toMatchObject([{ _id: 'manual-km', km: 100 }]);
    }
  );

  it('does not touch the databases it had not reached', async () => {
    const notes = [
      { _id: 'note-1', testo: 'x', modificato: '2026-11-02T09:30:00.000Z' }
    ];
    const notesDb = new FakeDb(notes);
    const kmDb = new FakeDb([local.km!]);
    await expect(
      restoreFromCloud(
        { ...cloud, notes: [] },
        { ...local, notes },
        new FakeDb(local.maintenances, 2),
        kmDb,
        notesDb,
        new FakeDb([])
      )
    ).rejects.toBeInstanceOf(RollbackError);
    expect(notesDb.docs).toEqual(notes);
    expect(notesDb.deletions + kmDb.deletions).toBe(0);
  });

  it('says when the local data could not be put back', async () => {
    const maintenanceDb = new FakeDb(local.maintenances, 2);
    const kmDb = new FakeDb([local.km!]);
    await expect(
      restoreFromCloud(
        cloud,
        local,
        maintenanceDb,
        kmDb,
        new FakeDb([]),
        new FakeDb([])
      )
    ).rejects.toBeInstanceOf(RollbackError);
    expect(kmDb.docs).toMatchObject([{ _id: 'manual-km', km: 100 }]);
  });
});
