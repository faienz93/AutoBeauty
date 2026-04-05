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
  IonList,
  IonRadio,
  IonRadioGroup,
  IonSpinner,
  IonToast,
  IonAlert,
} from '@ionic/react';
import { logOutOutline, syncOutline, addOutline } from 'ionicons/icons';
import { googleSheetsService, SpreadsheetInfo } from '../services/google/GoogleSheetsService';
import { useFetchMaintenances } from '../hooks/useFetchMaintenance';

// Logo Google SVG inline
const GoogleLogo = () => (
  <svg width="20" height="20" viewBox="0 0 48 48" style={{ marginRight: 8, verticalAlign: 'middle' }}>
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    <path fill="none" d="M0 0h48v48H0z" />
  </svg>
);

type Step = 'login' | 'picking' | 'synced';

const GoogleSyncItem = () => {
  const fetchMaintenances = useFetchMaintenances();

  const [step, setStep] = useState<Step>(googleSheetsService.isSignedIn() ? (googleSheetsService.getSavedSheet() ? 'synced' : 'picking') : 'login');
  const [sheets, setSheets] = useState<SpreadsheetInfo[]>([]);
  const [selectedSheetId, setSelectedSheetId] = useState<string>('');
  const [savedSheet, setSavedSheet] = useState<SpreadsheetInfo | null>(googleSheetsService.getSavedSheet());
  const [loading, setLoading] = useState(false);
  const [showNewAlert, setShowNewAlert] = useState(false);
  const [toast, setToast] = useState<{ message: string; color: 'success' | 'danger' } | null>(null);

  useEffect(() => {
    if (step === 'picking') {
      loadSheets();
    }
  }, [step]);

  const loadSheets = async () => {
    setLoading(true);
    try {
      const list = await googleSheetsService.listSpreadsheets();
      setSheets(list);
      if (list.length > 0) setSelectedSheetId(list[0].id);
    } catch {
      setToast({ message: 'Errore nel caricamento dei fogli Google.', color: 'danger' });
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async () => {
    setLoading(true);
    try {
      await googleSheetsService.signIn();
      setStep('picking');
    } catch (e) {
      console.error(e)
      setToast({ message: 'Accesso con Google non riuscito.', color: 'danger' });
    } finally {
      setLoading(false);
    }
  };

  const handleSelectSheet = async () => {
    const sheet = sheets.find((s) => s.id === selectedSheetId);
    if (!sheet) return;
    googleSheetsService.saveSheet(sheet);
    setSavedSheet(sheet);
    setStep('synced');
  };

  const handleCreateSheet = async (name: string) => {
    setLoading(true);
    try {
      const sheet = await googleSheetsService.createSpreadsheet(name);
      googleSheetsService.saveSheet(sheet);
      setSavedSheet(sheet);
      setStep('synced');
    } catch {
      setToast({ message: 'Errore nella creazione del foglio.', color: 'danger' });
    } finally {
      setLoading(false);
    }
  };

  const handleSync = async () => {
    if (!savedSheet) return;
    setLoading(true);
    try {
      const maintenances = await fetchMaintenances();
      await googleSheetsService.syncMaintenances(savedSheet.id, maintenances);
      setToast({ message: `Sincronizzati ${maintenances.length} record su "${savedSheet.name}".`, color: 'success' });
    } catch {
      setToast({ message: 'Errore durante la sincronizzazione.', color: 'danger' });
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await googleSheetsService.signOut();
    setSavedSheet(null);
    setSheets([]);
    setStep('login');
  };

  return (
    <>
      <IonCard>
        <IonCardHeader>
          <IonCardTitle>
            <GoogleLogo />
            Google Sheets
          </IonCardTitle>
        </IonCardHeader>

        <IonCardContent>
          {/* STEP: LOGIN */}
          {step === 'login' && (
            <>
              <p className="ion-padding-bottom">
                Sincronizza le tue manutenzioni su un foglio Google Sheet.
              </p>
              <IonButton expand="block" onClick={handleLogin} disabled={loading}>
                {loading ? <IonSpinner name="crescent" /> : <><GoogleLogo /> Accedi con Google</>}
              </IonButton>
            </>
          )}

          {/* STEP: PICKING */}
          {step === 'picking' && (
            <>
              <p className="ion-padding-bottom">Scegli un foglio esistente o creane uno nuovo.</p>

              {loading ? (
                <div className="ion-text-center ion-padding">
                  <IonSpinner name="crescent" />
                </div>
              ) : (
                <>
                  {sheets.length > 0 && (
                    <IonRadioGroup value={selectedSheetId} onIonChange={(e) => setSelectedSheetId(e.detail.value)}>
                      <IonList>
                        {sheets.map((s) => (
                          <IonItem key={s.id}>
                            <IonLabel>{s.name}</IonLabel>
                            <IonRadio slot="end" value={s.id} />
                          </IonItem>
                        ))}
                      </IonList>
                    </IonRadioGroup>
                  )}

                  {sheets.length > 0 && (
                    <IonButton expand="block" className="ion-margin-top" onClick={handleSelectSheet}>
                      Usa questo foglio
                    </IonButton>
                  )}

                  <IonButton expand="block" fill="outline" className="ion-margin-top" onClick={() => setShowNewAlert(true)}>
                    <IonIcon icon={addOutline} slot="start" />
                    Crea nuovo foglio
                  </IonButton>
                </>
              )}
            </>
          )}

          {/* STEP: SYNCED */}
          {step === 'synced' && savedSheet && (
            <>
              <IonItem lines="none" className="ion-margin-bottom">
                <IonLabel>
                  <strong>Foglio selezionato:</strong>
                  <br />
                  {savedSheet.name}
                </IonLabel>
              </IonItem>

              <IonButton expand="block" onClick={handleSync} disabled={loading} className="ion-margin-bottom">
                {loading ? <IonSpinner name="crescent" /> : <><IonIcon icon={syncOutline} slot="start" />Sincronizza ora</>}
              </IonButton>

              <IonButton expand="block" fill="outline" color="medium" onClick={() => setStep('picking')}>
                Cambia foglio
              </IonButton>

              <IonButton expand="block" fill="clear" color="danger" onClick={handleLogout} className="ion-margin-top">
                <IonIcon icon={logOutOutline} slot="start" />
                Disconnetti account
              </IonButton>
            </>
          )}
        </IonCardContent>
      </IonCard>

      <IonAlert
        isOpen={showNewAlert}
        header="Nuovo foglio"
        message="Inserisci il nome del nuovo foglio Google Sheets."
        inputs={[{ name: 'name', type: 'text', placeholder: 'AutoBeauty Manutenzioni' }]}
        buttons={[
          { text: 'Annulla', role: 'cancel', handler: () => setShowNewAlert(false) },
          {
            text: 'Crea',
            handler: (data) => {
              const name = data.name?.trim() || 'AutoBeauty Manutenzioni';
              handleCreateSheet(name);
              setShowNewAlert(false);
            },
          },
        ]}
        onDidDismiss={() => setShowNewAlert(false)}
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

export default GoogleSyncItem;
