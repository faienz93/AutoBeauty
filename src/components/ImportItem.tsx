import React, { useRef, useState } from 'react';
import { IonAlert, IonButton, IonCard, IonCardContent, IonCardHeader, IonCardTitle, IonIcon, IonItem, IonLabel, IonToast } from '@ionic/react';
import { addOutline, cloudUpload, informationCircle } from 'ionicons/icons';
import { CsvImportError, importMaintenances, readMaintenances } from '../services/csv/importMaintenances';
import { Maintenance } from '../types/MaintenanceType';
import { useKilometersDb, useMaintenanceDb } from '../hooks/useDbContext';
import { exportOnFileSystem } from '../utils/csvUtils';
import './ImportItem.css';

const data: Maintenance[] = [
  {
    data: '6 gen 2022',
    km: 83938,
    tipo: 'Gomme',
    costo: 30,
    note: 'Esempio di commento',
  },
  {
    data: '21 ago 2019',
    km: 62000,
    tipo: 'Tagliando',
    costo: 50,
    note: '',
  },
];

const ImportItem = () => {
  const inputRef = useRef<HTMLInputElement>(null);
  const db = useMaintenanceDb();
  const kmDb = useKilometersDb();

  const [file, setFile] = useState<File | null>(null);
  const [toast, setToast] = useState<{ message: string; color: 'success' | 'danger' | 'warning' } | null>(null);
  const [label, setLabel] = useState('Nessun File scelto');
  const [importError, setImportError] = useState<string | null>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0] || null;
    setFile(selectedFile);
    if (selectedFile) {
      setLabel(selectedFile.name);
    } else {
      setLabel('Nessun File scelto');
    }
  };

  const openFileDialog = () => {
    if (inputRef.current) {
      inputRef.current.click();
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    try {
      await importMaintenances(readMaintenances(await file.text()), db, kmDb);
      setToast({ message: 'File salvato con successo!', color: 'success' });
    } catch (error) {
      console.error(error);
      setImportError(error instanceof CsvImportError ? error.message : "Errore durante l'operazione.");
    } finally {
      setFile(null);
      setLabel('Nessun File scelto');
      // Without this, choosing the same file again after correcting it does nothing.
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleExport = async (event: React.MouseEvent) => {
    event.preventDefault();
    try {
      const exportResult = await exportOnFileSystem(data, 'template.csv');
      setToast(exportResult);
    } catch (error) {
      console.error('Errore durante il download del template:', error);
      setToast({ message: "Errore durante l'operazione.", color: 'danger' });
    }
  };

  return (
    <>
      <IonCard>
        <IonCardHeader>
          <IonCardTitle>Importa</IonCardTitle>
        </IonCardHeader>

        <IonCardContent>
          <p className="ion-padding-bottom">Seleziona un file per importare i tuoi dati preesistenti</p>
          <p className="ion-padding-bottom">
            <IonIcon icon={informationCircle} style={{ verticalAlign: 'middle' }} /> Non sai come formattare il file?{' '}
            <a href="#" onClick={handleExport} style={{ fontWeight: 'bold' }}>
              Scarica il template
            </a>
          </p>
          <IonButton expand="block" color={'secondary'} onClick={() => openFileDialog()} className="ion-margin-bottom">
            <IonIcon icon={cloudUpload} slot="start" />
          </IonButton>
          {/* REF: https://forum.ionicframework.com/t/ioninput-type-file/205203/2 */}
          <input style={{ display: 'none' }} ref={inputRef} type="file" accept=".csv,text/csv" onChange={handleFileChange} />
          <IonItem lines="none" className="ion-margin-bottom">
            <IonLabel>
              <strong>File Selezionato:</strong> {label}
            </IonLabel>
          </IonItem>

          <IonButton expand="block" onClick={() => handleUpload()} className="ion-margin-bottom">
            <IonIcon icon={addOutline} slot="start" />
            Aggiungi a Db
          </IonButton>
        </IonCardContent>
      </IonCard>
      <IonAlert
        isOpen={importError !== null}
        header="Importazione non riuscita"
        message={importError ?? ''}
        cssClass="import-error"
        buttons={['OK']}
        onDidDismiss={() => setImportError(null)}
      />
      <IonToast isOpen={toast !== null} onDidDismiss={() => setToast(null)} message={toast?.message} duration={3000} color={toast?.color} />
    </>
  );
};

export default ImportItem;
