import { useState } from 'react';
import { IonToast, useIonViewWillLeave, IonPage } from '@ionic/react';
import './ItemPage.css';
import { Maintenance } from '../types/MaintenanceType';
import { Header } from '../components/Header';
import { useMaintenanceDb } from '../hooks/useDbContext';
import { FormMaintenance } from '../components/FormMaintenance';
import { AddPagePrototype } from './AppuntiPrototype';
import { usePrototype } from './appuntiPrototypeStore';

const NewMaintenance = () => {
  const db = useMaintenanceDb();
  const { variant } = usePrototype();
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

  const form = (
    <FormMaintenance onChangeFormSumbission={handleSubmit}>
      <IonToast isOpen={toast !== null} onDidDismiss={() => setToast(null)} message={toast?.message} duration={3000} color={toast?.color} />
    </FormMaintenance>
  );

  // PROTOTYPE (issue 27): variant is null unless ?variant= was opened in development
  if (variant === 'D')
    return (
      <IonPage>
        <AddPagePrototype maintenanceForm={form} />
      </IonPage>
    );

  return (
    <IonPage>
      <Header title="Aggiungi Manutenzione" />

      {form}
    </IonPage>
  );
};

export default NewMaintenance;
