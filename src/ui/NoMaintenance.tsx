import { emojisIcon } from '../types/Icon';
import EmptyState from './EmptyState';

const NoMainteinance: React.FC = () => {
  return (
    <EmptyState
      icon={emojisIcon.settings}
      title="Non ci sono Manutenzioni"
      text="Inizia a tracciare le manutenzioni del tuo veicolo per tenere tutto sotto controllo"
      hint={
        <>
          {emojisIcon.lightbulb} Aggiungine una per iniziare {emojisIcon.smile}!
        </>
      }
    />
  );
};

export default NoMainteinance;
