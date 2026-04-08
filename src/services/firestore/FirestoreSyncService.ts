import { collection, doc, getDocs, getDoc, writeBatch } from 'firebase/firestore';
import { firestore } from '../../firebase';
import { Maintenance } from '../../types/MaintenanceType';
import { Kilometers } from '../../types/KilometersType';

const LAST_SYNC_KEY = 'cloud_last_sync';

export class FirestoreSyncService {
  private maintenancesCol(uid: string) {
    return collection(firestore, 'users', uid, 'maintenances');
  }

  private kmDocRef(uid: string) {
    return doc(firestore, 'users', uid, 'km', 'manual-km');
  }

  async upload(uid: string, maintenances: Maintenance[], km: Kilometers): Promise<void> {
    const batch = writeBatch(firestore);

    // Delete existing remote maintenances
    const existing = await getDocs(this.maintenancesCol(uid));
    existing.docs.forEach((d) => batch.delete(d.ref));

    // Write maintenances (strip PouchDB _rev)
    maintenances.forEach((m) => {
      const { _rev, ...data } = m;
      void _rev;
      const ref = doc(this.maintenancesCol(uid), m._id!);
      batch.set(ref, data);
    });

    // Write km (strip PouchDB _rev)
    const { _rev: _kmRev, ...kmData } = km;
    void _kmRev;
    batch.set(this.kmDocRef(uid), kmData);

    await batch.commit();
    localStorage.setItem(LAST_SYNC_KEY, new Date().toISOString());
  }

  async download(uid: string): Promise<{ maintenances: Maintenance[]; km: Kilometers | null }> {
    const [snapshot, kmSnap] = await Promise.all([
      getDocs(this.maintenancesCol(uid)),
      getDoc(this.kmDocRef(uid)),
    ]);

    const maintenances = snapshot.docs.map((d) => ({ ...d.data(), _id: d.id }) as Maintenance);
    const km = kmSnap.exists() ? ({ ...kmSnap.data(), _id: 'manual-km' } as Kilometers) : null;

    localStorage.setItem(LAST_SYNC_KEY, new Date().toISOString());
    return { maintenances, km };
  }

  getLastSync(): string | null {
    return localStorage.getItem(LAST_SYNC_KEY);
  }
}

export const firestoreSyncService = new FirestoreSyncService();
