import { useEffect, useState } from 'react';
import {
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardContent,
  IonItem,
  IonInput,
  IonButton,
  IonToggle,
  IonToast,
  IonIcon,
  IonSpinner,
  IonNote,
} from '@ionic/react';
import { cloudDoneOutline, cloudOfflineOutline, syncOutline, warningOutline } from 'ionicons/icons';
import { SyncConfigService } from '../services/sync/SyncConfigService';
import { RemoteDbConfig, SyncStatus } from '../services/sync/SyncTypes';
import { useSyncStatus } from '../hooks/useDbContext';

const getSyncIcon = (status: SyncStatus) => {
  switch (status) {
    case 'success':
      return cloudDoneOutline;
    case 'error':
      return warningOutline;
    case 'offline':
      return cloudOfflineOutline;
    default:
      return syncOutline;
  }
};

const SyncSettings = () => {
  const { syncStatus, lastSyncResults, triggerSync } = useSyncStatus();

  const [remoteUrl, setRemoteUrl] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [enabled, setEnabled] = useState(false);
  const [toast, setToast] = useState<{ message: string; color: 'success' | 'danger' | 'warning' } | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    SyncConfigService.getConfig().then((config) => {
      if (config) {
        setRemoteUrl(config.remoteUrl);
        setUsername(config.username);
        setPassword(config.password);
        setEnabled(config.enabled);
      }
    });
  }, []);

  const handleSave = async () => {
    if (enabled && (!remoteUrl || !username || !password)) {
      setToast({ message: 'Compila tutti i campi per abilitare la sync.', color: 'warning' });
      return;
    }
    setIsSaving(true);
    try {
      const config: RemoteDbConfig = { remoteUrl, username, password, enabled };
      await SyncConfigService.saveConfig(config);
      setToast({ message: 'Configurazione salvata!', color: 'success' });
    } catch {
      setToast({ message: 'Errore nel salvare la configurazione.', color: 'danger' });
    }
    setIsSaving(false);
  };

  const handleSyncNow = async () => {
    await handleSave();
    await triggerSync();
  };

  useEffect(() => {
    if (!lastSyncResults) return;
    const m = lastSyncResults.maintenance;
    const k = lastSyncResults.kilometers;
    if (m.status === 'success' && k.status === 'success') {
      setToast({ message: 'Sincronizzazione completata!', color: 'success' });
    } else if (m.status !== 'idle' || k.status !== 'idle') {
      setToast({ message: m.message || k.message || 'Errore durante la sync.', color: 'danger' });
    }
  }, [lastSyncResults]);

  return (
    <>
      <IonCard>
        <IonCardHeader>
          <IonCardTitle>
            <IonIcon icon={getSyncIcon(syncStatus)} style={{ verticalAlign: 'middle', marginRight: '8px' }} />
            Sincronizzazione
          </IonCardTitle>
        </IonCardHeader>
        <IonCardContent>
          <IonItem>
            <IonToggle checked={enabled} onIonChange={(e) => setEnabled(e.detail.checked)}>
              Abilita Sync
            </IonToggle>
          </IonItem>

          {enabled && (
            <>
              <IonItem>
                <IonInput
                  label="URL Server"
                  labelPlacement="stacked"
                  placeholder="https://couch.example.com"
                  value={remoteUrl}
                  onIonInput={(e) => setRemoteUrl(e.detail.value || '')}
                  type="url"
                />
              </IonItem>
              <IonItem>
                <IonInput
                  label="Username"
                  labelPlacement="stacked"
                  value={username}
                  onIonInput={(e) => setUsername(e.detail.value || '')}
                />
              </IonItem>
              <IonItem>
                <IonInput
                  label="Password"
                  labelPlacement="stacked"
                  value={password}
                  onIonInput={(e) => setPassword(e.detail.value || '')}
                  type="password"
                />
              </IonItem>

              <IonButton expand="block" onClick={handleSave} className="ion-margin-top" disabled={isSaving}>
                {isSaving ? <IonSpinner name="crescent" /> : 'Salva Configurazione'}
              </IonButton>

              <IonButton
                expand="block"
                color="secondary"
                onClick={handleSyncNow}
                className="ion-margin-top"
                disabled={syncStatus === 'syncing'}
              >
                {syncStatus === 'syncing' ? <IonSpinner name="crescent" /> : 'Sincronizza Ora'}
              </IonButton>

              {lastSyncResults && lastSyncResults.maintenance.status !== 'idle' && (
                <IonNote className="ion-padding-top" style={{ display: 'block', marginTop: '12px' }}>
                  <p>Manutenzioni: {lastSyncResults.maintenance.message}</p>
                  <p>Chilometri: {lastSyncResults.kilometers.message}</p>
                </IonNote>
              )}
            </>
          )}
        </IonCardContent>
      </IonCard>
      <IonToast
        isOpen={toast !== null}
        onDidDismiss={() => setToast(null)}
        message={toast?.message}
        duration={3000}
        color={toast?.color}
      />
    </>
  );
};

export default SyncSettings;
