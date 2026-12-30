import { useState } from 'react';
import { IonButton, IonCard, IonCardContent, IonCardHeader, IonCardTitle, IonIcon, IonToast } from '@ionic/react';
import { AlertConfirmation } from './AlertConfirmation';
import { useDueDatesDb, useKilometersDb, useMaintenanceDb, useNotesDb } from '../hooks/useDbContext';
import { trashOutline } from 'ionicons/icons';

const cloudBackupNotice = import.meta.env.VITE_ENABLE_CLOUD_SYNC === 'true' ? ' Se hai salvato un backup su cloud, resta nel tuo Google Drive.' : '';

const DeleteAllItem = () => {
  const [isSuccess, setIsSuccess] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [toastOpen, setToastOpen] = useState(false);
  const maintenanceDb = useMaintenanceDb();
  const kmDb = useKilometersDb();
  const notesDb = useNotesDb();
  const dueDatesDb = useDueDatesDb();

  const handleDelete = async () => {
    try {
      await maintenanceDb.deleteDatabase();
      await kmDb.deleteDatabase();
      await notesDb.deleteDatabase();
      await dueDatesDb.deleteDatabase();

      setIsSuccess(true);
    } catch (error) {
      console.error('Errore durante la cancellazione:', error);
      setIsSuccess(false);
    } finally {
      setToastOpen(true);
    }
  };

  return (
    <>
      <IonCard>
        <IonCardHeader>
          <IonCardTitle>Cancella tutto</IonCardTitle>
        </IonCardHeader>
        <IonCardContent>
          <p className="ion-padding-bottom">Cancella dal telefono tutte le manutenzioni, il KM manuale, le note e le scadenze.</p>

          <IonButton expand="block" color={'danger'} onClick={() => setConfirmDelete(true)} className="ion-margin-bottom">
            <IonIcon icon={trashOutline} slot="start" />
            Cancella
          </IonButton>
        </IonCardContent>
      </IonCard>

      <AlertConfirmation
        msg={`Sei sicuro di voler cancellare tutti i dati del telefono? Perderai le manutenzioni, il KM manuale, le note e le scadenze. Questa azione non può essere annullata.${cloudBackupNotice}`}
        trigger="delete-allitem"
        isOpen={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => handleDelete()}
      />

      <IonToast
        isOpen={toastOpen && isSuccess}
        onDidDismiss={() => setToastOpen(false)}
        color="success"
        message="Cancellazione avvenuta con successo"
        duration={1000}
      />

      <IonToast
        isOpen={toastOpen && !isSuccess}
        onDidDismiss={() => setToastOpen(false)}
        color="danger"
        message="Errore durante la cancellazione"
        duration={1000}
      />
    </>
  );
};

export default DeleteAllItem;
