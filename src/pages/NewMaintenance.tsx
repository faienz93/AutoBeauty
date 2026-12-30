import { useState } from 'react';
import { IonLabel, IonPage, IonSegment, IonSegmentButton, IonToast, IonToolbar, useIonViewWillLeave } from '@ionic/react';
import './ItemPage.css';
import { Maintenance } from '../types/MaintenanceType';
import { Header } from '../components/Header';
import { useMaintenanceDb } from '../hooks/useDbContext';
import { FormMaintenance } from '../components/FormMaintenance';
import { NoteForm } from '../components/NoteForm';
import { DueDateForm } from '../components/DueDateForm';

type Kind = 'manutenzione' | 'nota' | 'scadenza';

// All the forms stay in the page, so a change of mind loses no text.
const shownIf = (isShown: boolean) => ({ display: isShown ? 'contents' : 'none' });

const NewMaintenance = () => {
  const db = useMaintenanceDb();
  const [kind, setKind] = useState<Kind>('manutenzione');
  const [toast, setToast] = useState<{ message: string; color: 'success' | 'danger' } | null>(null);

  const handleSubmit = async (maintenance: Maintenance) => {
    try {
      await db.put(maintenance);
      setToast({ message: 'Manutenzione aggiunta con successo!', color: 'success' });
    } catch (error) {
      console.error('Error adding maintenance:', error);
      setToast({ message: "Errore durante l'aggiunta della manutenzione", color: 'danger' });
    }
  };

  useIonViewWillLeave(() => {
    setToast(null);
  });

  return (
    <IonPage>
      <Header title="Aggiungi">
        <IonToolbar>
          <IonSegment scrollable value={kind} onIonChange={(e) => setKind(e.detail.value as Kind)}>
            <IonSegmentButton value="manutenzione">
              <IonLabel>Manutenzione</IonLabel>
            </IonSegmentButton>
            <IonSegmentButton value="nota">
              <IonLabel>Nota</IonLabel>
            </IonSegmentButton>
            <IonSegmentButton value="scadenza">
              <IonLabel>Scadenza</IonLabel>
            </IonSegmentButton>
          </IonSegment>
        </IonToolbar>
      </Header>

      <div style={shownIf(kind === 'manutenzione')}>
        <FormMaintenance onChangeFormSumbission={handleSubmit}>
          <IonToast isOpen={toast !== null} onDidDismiss={() => setToast(null)} message={toast?.message} duration={3000} color={toast?.color} />
        </FormMaintenance>
      </div>
      <div style={shownIf(kind === 'nota')}>
        <NoteForm />
      </div>
      <div style={shownIf(kind === 'scadenza')}>
        <DueDateForm />
      </div>
    </IonPage>
  );
};

export default NewMaintenance;
