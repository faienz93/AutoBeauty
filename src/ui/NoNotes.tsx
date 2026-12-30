import { IonIcon } from '@ionic/react';
import { documentTextOutline } from 'ionicons/icons';
import EmptyState from './EmptyState';

/** `failed`: the Notes could not be read, so the user must not think that they are lost. */
const NoNotes = ({ failed }: { failed: boolean }) => {
  if (failed) {
    return (
      <EmptyState
        icon={<IonIcon icon={documentTextOutline} />}
        title="Note non disponibili"
        text="Non è stato possibile leggere le note"
        hint="Chiudi l'app, riaprila e riprova"
      />
    );
  }
  return (
    <EmptyState
      icon={<IonIcon icon={documentTextOutline} />}
      title="Non ci sono Note"
      text="Scrivi qui quello che vuoi ricordare della tua auto, senza tipo, KM o costo"
      hint="Tocca Aggiungi in basso, poi Nota"
    />
  );
};

export default NoNotes;
