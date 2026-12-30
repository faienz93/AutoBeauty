import { useState } from 'react';
import { IonAlert, IonButton, IonCard, IonCardContent, IonCardHeader, IonCardTitle, IonIcon, IonSpinner, IonToast } from '@ionic/react';
import { cloudDownloadOutline, cloudUploadOutline, logOutOutline, trashOutline } from 'ionicons/icons';
import { useCloudBackup } from '../hooks/useCloudBackup';
import { DriveAccess } from '../services/cloudBackup/driveAccess';
import { CancelledError, CloudBackupError, InvalidRecordsError } from '../services/cloudBackup/errors';
import { ExistingBackup, RestorePlan, WrittenRecords } from '../services/cloudBackup/cloudBackup';
import { getDateToString } from '../utils/dateUtils';
import './ImportItem.css';

interface Confirmation {
  header: string;
  message: string;
  button: string;
  onConfirm: () => Promise<void>;
}

const formatDate = (iso: string) => {
  const date = new Date(iso);
  return `${getDateToString(date)} alle ${date.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}`;
};

const countMaintenances = (count: number) => (count === 1 ? '1 manutenzione' : `${count} manutenzioni`);

const countNotes = (count: number) => (count === 1 ? '1 nota' : `${count} note`);

const countDueDates = (count: number) => (count === 1 ? '1 scadenza' : `${count} scadenze`);

const joinWithAnd = (parts: string[]) => [parts.slice(0, -1).join(', '), ...parts.slice(-1)].filter(Boolean).join(' e ');

const countRecords = ({ maintenances, notes, dueDates }: WrittenRecords) =>
  joinWithAnd([
    countMaintenances(maintenances),
    ...(notes === undefined ? [] : [countNotes(notes)]),
    ...(dueDates === undefined ? [] : [countDueDates(dueDates)]),
  ]);

const describeBackup = ({ savedAt, maintenances, notes, dueDates }: ExistingBackup) =>
  `del ${formatDate(savedAt)}, ${maintenances === undefined ? 'che non si riesce a leggere' : `con ${countRecords({ maintenances, notes, dueDates })}`}`;

const describeLoss = ({ content, phone }: RestorePlan) => {
  const lost = [
    phone.maintenances > 0 && countMaintenances(phone.maintenances),
    phone.notes > 0 && content.notes && countNotes(phone.notes),
    phone.dueDates > 0 && content.dueDates && countDueDates(phone.dueDates),
    phone.manualKm > 0 && content.manualKm && `il KM manuale (${phone.manualKm.toLocaleString('it-IT')} km)`,
  ].filter((part) => typeof part === 'string');
  const sentences = [
    lost.length > 0 ? `Sul telefono verranno sostituiti: ${joinWithAnd(lost)}.` : 'Sul telefono non ci sono dati da sostituire.',
    phone.manualKm > 0 && !content.manualKm && 'Il KM manuale del telefono resta.',
    phone.notes > 0 && !content.notes && 'Le note del telefono restano.',
    phone.dueDates > 0 && !content.dueDates && 'Le scadenze del telefono restano.',
  ];
  return sentences.filter(Boolean).join(' ');
};

const CloudBackupItem = ({ access }: { access: DriveAccess }) => {
  const backup = useCloudBackup(access);
  const [connection, setConnection] = useState(backup.readConnection);
  const [busy, setBusy] = useState(false);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [invalidRecords, setInvalidRecords] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; color: 'success' | 'danger' } | null>(null);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    // Otherwise a previous toast that is about to close would take the new message with it.
    setToast(null);
    try {
      await action();
    } catch (error) {
      if (error instanceof CancelledError) return;
      if (error instanceof InvalidRecordsError) {
        setInvalidRecords(error.message);
        return;
      }
      if (!(error instanceof CloudBackupError)) console.error('Cloud backup failed:', error);
      setToast({ message: error instanceof CloudBackupError ? error.message : 'Operazione non riuscita. Riprova.', color: 'danger' });
    } finally {
      setConnection(backup.readConnection());
      setBusy(false);
    }
  };

  const save = async (replaced: ExistingBackup | null) => {
    const saved = await backup.save(replaced);
    setToast({ message: `Backup salvato: ${countRecords(saved)}.`, color: 'success' });
  };

  const handleSave = () =>
    run(async () => {
      const existing = await backup.prepareSave();
      if (!existing) return save(null);
      setConfirmation({
        header: 'Sostituire il backup?',
        message: `Nel tuo Google Drive c'è già un backup ${describeBackup(existing)}. Verrà sostituito con i dati di questo telefono.`,
        button: 'Sostituisci',
        onConfirm: () => save(existing),
      });
    });

  const handleRestore = () =>
    run(async () => {
      const plan = await backup.prepareRestore();
      setConfirmation({
        header: 'Ripristinare il backup?',
        message: `Verrà ripristinato il backup ${describeBackup(plan.existing)}. ${describeLoss(plan)}`,
        button: 'Ripristina',
        onConfirm: async () => {
          const restored = await backup.restore(plan);
          setToast({ message: `Backup ripristinato: ${countRecords(restored)}.`, color: 'success' });
        },
      });
    });

  const handleDelete = () =>
    run(async () => {
      const plan = await backup.prepareDelete();
      const found =
        plan.ids.length === 1
          ? `il backup del ${formatDate(plan.lastModifiedAt)}`
          : `${plan.ids.length} file di backup, l'ultimo del ${formatDate(plan.lastModifiedAt)}`;
      setConfirmation({
        header: 'Eliminare il backup?',
        message: `Dal tuo Google Drive verrà eliminato per sempre: ${found}. I dati del telefono restano.`,
        button: 'Elimina',
        onConfirm: async () => {
          await backup.deleteFiles(plan);
          setToast({ message: 'Backup eliminato dal tuo Google Drive.', color: 'success' });
        },
      });
    });

  const handleDisconnect = () => {
    backup.disconnect();
    setConnection(backup.readConnection());
    setToast({ message: 'Account scollegato. Il backup resta nel tuo Google Drive.', color: 'success' });
  };

  return (
    <>
      <IonCard>
        <IonCardHeader>
          <IonCardTitle>Backup su cloud</IonCardTitle>
        </IonCardHeader>
        <IonCardContent>
          <p className="ion-padding-bottom">La copia va nel tuo Google Drive. Noi non la vediamo.</p>
          {connection.account && <p className="ion-padding-bottom">Account: {connection.account}</p>}
          {connection.lastSavedAt && <p className="ion-padding-bottom">Ultimo backup: {formatDate(connection.lastSavedAt)}</p>}

          <IonButton expand="block" onClick={handleSave} disabled={busy} className="ion-margin-bottom">
            {busy ? <IonSpinner name="crescent" slot="start" /> : <IonIcon icon={cloudUploadOutline} slot="start" />}
            Salva backup
          </IonButton>

          <IonButton expand="block" fill="outline" onClick={handleRestore} disabled={busy} className="ion-margin-bottom">
            <IonIcon icon={cloudDownloadOutline} slot="start" />
            Ripristina backup
          </IonButton>

          <IonButton expand="block" color="danger" onClick={handleDelete} disabled={busy} className="ion-margin-bottom">
            <IonIcon icon={trashOutline} slot="start" />
            Elimina backup
          </IonButton>

          {connection.connected && (
            <IonButton expand="block" fill="clear" onClick={handleDisconnect} disabled={busy}>
              <IonIcon icon={logOutOutline} slot="start" />
              Scollega account
            </IonButton>
          )}
        </IonCardContent>
      </IonCard>

      <IonAlert
        isOpen={confirmation !== null}
        header={confirmation?.header}
        message={confirmation?.message}
        buttons={[
          { text: 'Annulla', role: 'cancel' },
          { text: confirmation?.button ?? '', role: 'destructive', handler: () => void (confirmation && run(confirmation.onConfirm)) },
        ]}
        onDidDismiss={() => setConfirmation(null)}
      />
      <IonAlert
        isOpen={invalidRecords !== null}
        header="Dati non validi"
        message={invalidRecords ?? ''}
        cssClass="import-error"
        buttons={['OK']}
        onDidDismiss={() => setInvalidRecords(null)}
      />
      <IonToast isOpen={toast !== null} onDidDismiss={() => setToast(null)} message={toast?.message} duration={3500} color={toast?.color} />
    </>
  );
};

export default CloudBackupItem;
