import { useEffect, useRef, useState } from 'react';
import { IonAlert } from '@ionic/react';
import { useHistory } from 'react-router-dom';

interface UnsavedTextAlertProps {
  /** True while there is text that would be lost. */
  unsaved: boolean;
  /** The user chose to lose the text. */
  onDiscard: () => void;
}

/** Stops every way out of the page (tabs, back button, links) until the user decides about the unsaved text. */
export const UnsavedTextAlert = ({ unsaved, onDiscard }: UnsavedTextAlertProps) => {
  const history = useHistory();
  const [isOpen, setIsOpen] = useState(false);
  const blockedNavigation = useRef<(() => void) | null>(null);
  const isAllowed = useRef(false);

  useEffect(() => {
    if (!unsaved) return;

    const unblock = history.block((location, action) => {
      if (isAllowed.current) return;
      blockedNavigation.current = () => {
        if (action === 'POP') history.goBack();
        else if (action === 'REPLACE') history.replace(location);
        else history.push(location);
      };
      setIsOpen(true);
      return false;
    });
    // In the browser, closing or reloading the page does not go through the router.
    const warnBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warnBeforeUnload);

    return () => {
      unblock();
      window.removeEventListener('beforeunload', warnBeforeUnload);
      isAllowed.current = false;
    };
  }, [unsaved, history]);

  const leave = () => {
    // Stays allowed until the text is discarded: going back in the history is asynchronous.
    isAllowed.current = true;
    onDiscard();
    blockedNavigation.current?.();
  };

  const stay = () => {
    // Ionic remembers the navigation that was stopped and would mix it with the next one. Replacing the page with itself clears it.
    isAllowed.current = true;
    history.replace(history.location);
    isAllowed.current = false;
  };

  return (
    <IonAlert
      isOpen={isOpen}
      header="Attenzione"
      message="La nota non è salvata. Vuoi uscire lo stesso?"
      buttons={[
        { text: 'Continua a scrivere', role: 'cancel' },
        { text: 'Esci senza salvare', role: 'destructive' },
      ]}
      onDidDismiss={({ detail }) => {
        setIsOpen(false);
        if (detail.role === 'destructive') leave();
        else stay();
      }}
    />
  );
};
