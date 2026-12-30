import { IonPage } from '@ionic/react';
import { RouteComponentProps } from 'react-router-dom';
import { DueDateForm } from '../components/DueDateForm';
import { Header } from '../components/Header';
import { findDueDateType } from '../utils/dueDateRecord';

const UpdateDueDate: React.FC<RouteComponentProps<{ id: string }>> = ({ match }) => (
  <IonPage>
    <Header title="Modifica Scadenza" />
    <DueDateForm key={match.params.id} initialType={findDueDateType(match.params.id)} />
  </IonPage>
);

export default UpdateDueDate;
