import {
  IonContent,
  IonHeader,
  IonPage,
  IonTitle,
  IonToolbar,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardTitle,
  IonIcon,
  IonItem,
  IonLabel,
  IonButton,
} from '@ionic/react';
import { cloudUpload, create, list, cafe, build, time, car, shieldCheckmark } from 'ionicons/icons';

// Google Play requires the privacy policy to be reachable from inside the app too.
const PRIVACY_POLICY_URL = 'https://faienz93.github.io/autobeauty/privacy-policy';

// Build with VITE_SHOW_DONATIONS=false to ship without the donation links (e.g. if Play review rejects them).
const SHOW_DONATIONS_DEFAULT = import.meta.env.VITE_SHOW_DONATIONS !== 'false';

interface InfoPageProps {
  showDonations?: boolean;
}

const InfoPage: React.FC<InfoPageProps> = ({ showDonations = SHOW_DONATIONS_DEFAULT }) => {
  const privacySummary =
    import.meta.env.VITE_ENABLE_CLOUD_SYNC === 'true'
      ? 'I tuoi dati restano sul telefono. Solo se salvi un backup, una copia va nel tuo Google Drive. Noi non riceviamo nessun dato.'
      : 'I tuoi dati restano sul telefono: AutoBeauty non raccoglie e non condivide dati personali.';

  const openDonationLink = (platform: 'buymeacoffee' | 'paypal') => {
    const links = {
      buymeacoffee: 'https://www.buymeacoffee.com/faienz93',
      paypal: 'https://www.paypal.com/paypalme/afaienza93',
    };
    window.open(links[platform], '_blank');
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Informazioni</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <IonCard>
          <IonCardHeader>
            <IonCardTitle>Funzionalità Principali</IonCardTitle>
          </IonCardHeader>
          <IonCardContent>
            <IonItem>
              <IonIcon icon={create} slot="start" />
              <IonLabel>
                <h2>Registra Manutenzione</h2>
                <p>Inserisci data, chilometri, tipo di intervento e costo</p>
              </IonLabel>
            </IonItem>

            <IonItem>
              <IonIcon icon={list} slot="start" />
              <IonLabel>
                <h2>Storico Completo</h2>
                <p>Visualizza tutti gli interventi effettuati</p>
              </IonLabel>
            </IonItem>

            <IonItem>
              <IonIcon icon={cloudUpload} slot="start" />
              <IonLabel>
                <h2>Importazione/Esportazione</h2>
                <p>Gestisci i dati tramite file CSV</p>
              </IonLabel>
            </IonItem>
          </IonCardContent>
        </IonCard>

        <IonCard>
          <IonCardHeader>
            <IonCardTitle>Calcolo Manutenzioni</IonCardTitle>
          </IonCardHeader>
          <IonCardContent>
            <IonItem>
              <IonIcon icon={car} slot="start" />
              <IonLabel className="ion-text-wrap">
                <h2>Gomme</h2>
                <p>Viene segnalato quando la differenza tra i km attuali e quelli dell'ultimo cambio supera 10.000 km</p>
              </IonLabel>
            </IonItem>

            <IonItem>
              <IonIcon icon={build} slot="start" />
              <IonLabel className="ion-text-wrap">
                <h2>Tagliando</h2>
                <p>
                  Viene segnalato quando la differenza tra i km attuali e quelli dell'ultimo tagliando supera 15.000 km o se è trascorso un periodo di tempo
                  superiore ai 2 anni
                </p>
              </IonLabel>
            </IonItem>

            <IonItem>
              <IonIcon icon={time} slot="start" />
              <IonLabel className="ion-text-wrap">
                <h2>Revisione</h2>
                <p>Viene segnalato quando sono trascorsi 24 mesi (2 anni) dall'ultima revisione</p>
              </IonLabel>
            </IonItem>

            <IonItem lines="none">
              <IonLabel className="ion-text-wrap">
                <p className="ion-padding-top">
                  Il sistema mostra "Da fare" in rosso quando è necessario effettuare la manutenzione, altrimenti viene mostrato "Tutto sotto controllo" in
                  verde.
                </p>
              </IonLabel>
            </IonItem>
          </IonCardContent>
        </IonCard>

        {showDonations && (
          <IonCard>
            <IonCardHeader>
              <IonCardTitle>Supporta l'App</IonCardTitle>
            </IonCardHeader>
            <IonCardContent>
              <p className="ion-padding-bottom">
                AutoBeauty è completamente gratuita e open source. Se trovi l'app utile, puoi supportare lo sviluppo con una donazione:
              </p>

              <IonButton expand="block" onClick={() => openDonationLink('buymeacoffee')} className="ion-margin-bottom">
                <IonIcon icon={cafe} slot="start" />
                Offrimi un caffè
              </IonButton>

              <IonButton expand="block" color="secondary" onClick={() => openDonationLink('paypal')}>
                Dona con PayPal
              </IonButton>
            </IonCardContent>
          </IonCard>
        )}

        <IonCard>
          <IonCardHeader>
            <IonCardTitle>Privacy</IonCardTitle>
          </IonCardHeader>
          <IonCardContent>
            <p className="ion-padding-bottom">{privacySummary}</p>

            <IonButton expand="block" fill="outline" onClick={() => window.open(PRIVACY_POLICY_URL, '_blank')}>
              <IonIcon icon={shieldCheckmark} slot="start" />
              Leggi la privacy policy
            </IonButton>
          </IonCardContent>
        </IonCard>
      </IonContent>
    </IonPage>
  );
};

export default InfoPage;
