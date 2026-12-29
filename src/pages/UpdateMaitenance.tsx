import { RouteComponentProps } from 'react-router-dom';
import { useMaintenanceDb } from '../hooks/useDbContext';
import { useEffect, useState } from 'react';
import { Maintenance } from '../types/MaintenanceType';
import { IonToast, IonPage, useIonViewWillLeave } from '@ionic/react';
import { Header } from '../components/Header';
import { FormMaintenance } from '../components/FormMaintenance';

const UpdateMaintenance: React.FC<RouteComponentProps<{ id: string }>> = ({ match }) => {
  const [toast, setToast] = useState<{ message: string; color: 'success' | 'danger' } | null>(null);
  const db = useMaintenanceDb();
  const id = match.params.id;

  const [item, setItem] = useState<Maintenance | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    db.get<Maintenance>(id)
      .then((fetched) => {
        setItem(fetched);
        setLoading(false);
      })
      .catch((error) => {
        console.error('Errore nel recupero item', error);
        setLoading(false);
      });
  }, [id, db]);

  useIonViewWillLeave(() => {
    setToast(null);
  });

  if (loading) return <div>Caricamento…</div>;
  if (!item) return <div>Item non trovato</div>;

  const handleSubmit = async (maintenance: Maintenance) => {
    try {
      const { rev } = await db.put(maintenance);
      // The next save on this page needs the new revision.
      setItem({ ...maintenance, _rev: rev });
      setToast({ message: 'Manutenzione modificata con successo!', color: 'success' });
    } catch (error) {
      console.error('Error updating maintenance:', error);
      setToast({ message: 'Errore durante la modifica della manutenzione', color: 'danger' });
    }
  };

  return (
    <IonPage>
      <Header title="Modifica Manutenzione" />

      <FormMaintenance editData={item} onChangeFormSumbission={handleSubmit}>
        <IonToast isOpen={toast !== null} onDidDismiss={() => setToast(null)} message={toast?.message} duration={3000} color={toast?.color} />
      </FormMaintenance>
    </IonPage>
  );
};

export default UpdateMaintenance;
