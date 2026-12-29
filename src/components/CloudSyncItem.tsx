import { useState, useEffect } from 'react';
import {
  IonButton,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardTitle,
  IonIcon,
  IonItem,
  IonLabel,
  IonSpinner,
  IonToast,
  IonAlert,
} from '@ionic/react';
import { cloudUploadOutline, cloudDownloadOutline, logOutOutline } from 'ionicons/icons';
import { User } from 'firebase/auth';
import { GoogleAuthProvider, signInWithCredential } from 'firebase/auth';
import { FirebaseAuthentication } from '@capacitor-firebase/authentication';
import { firebaseAuth, } from '../firebase';
import { firestoreSyncService } from '../services/firestore/FirestoreSyncService';
import { EmptyCloudError, restoreFromCloud } from '../services/firestore/restoreFromCloud';
import { useFetchMaintenances } from '../hooks/useFetchMaintenance';
import { useFetchManualKm } from '../hooks/useFetchManualKm';
import { useMaintenanceDb, useKilometersDb } from '../hooks/useDbContext';

const CloudSyncItem = () => {
  const [user, setUser] = useState<User | null>(firebaseAuth.currentUser);
  const [loading, setLoading] = useState(false);
  const [showDownloadAlert, setShowDownloadAlert] = useState(false);
  const [toast, setToast] = useState<{ message: string; color: 'success' | 'danger' } | null>(null);

  const fetchMaintenances = useFetchMaintenances();
  const fetchManualKm = useFetchManualKm();
  const maintenanceDb = useMaintenanceDb();
  const kmDb = useKilometersDb();

  useEffect(() => {
    return firebaseAuth.onAuthStateChanged(setUser);
  }, []);

  const formatLastSync = (): string | null => {
    const iso = firestoreSyncService.getLastSync();
    if (!iso) return null;
    return new Date(iso).toLocaleString('it-IT');
  };

  const handleSignIn = async () => {
    setLoading(true);
    try {
      const result = await FirebaseAuthentication.signInWithGoogle();
      const idToken = result.credential?.idToken;
      if (!idToken) throw new Error('Nessun token ricevuto');
      const credential = GoogleAuthProvider.credential(idToken);
      await signInWithCredential(firebaseAuth, credential);
    } catch {
      setToast({ message: 'Accesso non riuscito.', color: 'danger' });
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    await FirebaseAuthentication.signOut();
    await firebaseAuth.signOut();
  };

  const handleUpload = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [maintenances, km] = await Promise.all([fetchMaintenances(), fetchManualKm()]);
      await firestoreSyncService.upload(user.uid, maintenances, km);
      setToast({ message: `${maintenances.length} record caricati sul cloud.`, color: 'success' });
    } catch {
      setToast({ message: 'Errore durante il caricamento.', color: 'danger' });
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [cloud, maintenances, km] = await Promise.all([firestoreSyncService.download(user.uid), fetchMaintenances(), fetchManualKm()]);
      await restoreFromCloud(cloud, { maintenances, km }, maintenanceDb, kmDb);
      setToast({ message: `${cloud.maintenances.length} record ripristinati dal cloud.`, color: 'success' });
    } catch (error) {
      const message = error instanceof EmptyCloudError ? 'Nessun dato sul cloud: i dati locali non sono stati modificati.' : 'Errore durante il ripristino.';
      setToast({ message, color: 'danger' });
    } finally {
      setLoading(false);
    }
  };

  const lastSync = formatLastSync();

  return (
    <>
      <IonCard>
        <IonCardHeader>
          <IonCardTitle>Sincronizzazione Cloud</IonCardTitle>
        </IonCardHeader>

        <IonCardContent>
          {!user ? (
            <>
              <p className="ion-padding-bottom">
                Accedi con Google per sincronizzare i dati tra i tuoi dispositivi.
              </p>
              <IonButton expand="block" onClick={handleSignIn} disabled={loading}>
                {loading ? <IonSpinner name="crescent" /> : 'Accedi con Google'}
              </IonButton>
            </>
          ) : (
            <>
              <IonItem lines="none" className="ion-margin-bottom">
                <IonLabel>
                  <strong>{user.displayName ?? user.email}</strong>
                  {lastSync && (
                    <>
                      <br />
                      <small>Ultima sync: {lastSync}</small>
                    </>
                  )}
                </IonLabel>
              </IonItem>

              <IonButton expand="block" onClick={handleUpload} disabled={loading} className="ion-margin-bottom">
                {loading ? <IonSpinner name="crescent" /> : (
                  <><IonIcon icon={cloudUploadOutline} slot="start" />Carica sul cloud</>
                )}
              </IonButton>

              <IonButton expand="block" fill="outline" onClick={() => setShowDownloadAlert(true)} disabled={loading}>
                <IonIcon icon={cloudDownloadOutline} slot="start" />
                Scarica dal cloud
              </IonButton>

              <IonButton expand="block" fill="clear" color="medium" onClick={handleSignOut} className="ion-margin-top">
                <IonIcon icon={logOutOutline} slot="start" />
                Disconnetti
              </IonButton>
            </>
          )}
        </IonCardContent>
      </IonCard>

      <IonAlert
        isOpen={showDownloadAlert}
        header="Scarica dal cloud"
        message="I dati locali verranno sostituiti con quelli del cloud. Continuare?"
        buttons={[
          { text: 'Annulla', role: 'cancel', handler: () => setShowDownloadAlert(false) },
          {
            text: 'Sostituisci',
            role: 'destructive',
            handler: () => {
              setShowDownloadAlert(false);
              handleDownload();
            },
          },
        ]}
        onDidDismiss={() => setShowDownloadAlert(false)}
      />

      <IonToast
        isOpen={toast !== null}
        onDidDismiss={() => setToast(null)}
        message={toast?.message}
        duration={3500}
        color={toast?.color}
      />
    </>
  );
};

export default CloudSyncItem;
