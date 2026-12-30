import { useCallback, useEffect, useState } from 'react';
import { IonChip, IonContent, IonIcon, IonLabel, IonList, IonPage, IonToolbar, useIonViewWillEnter } from '@ionic/react';
import { checkmark } from 'ionicons/icons';
import { useHistory, useLocation } from 'react-router-dom';
import { Maintenance } from '../types/MaintenanceType';
import { Note } from '../types/NoteType';
import { ListFilter } from '../types/ListFilter';
import { Header } from '../components/Header';
import { ListItem } from '../components/ListItem';
import { NoteItem } from '../components/NoteItem';
import { useFetchMaintenances } from '../hooks/useFetchMaintenance';
import { useFetchNotes } from '../hooks/useFetchNotes';
import { getStringToDate } from '../utils/dateUtils';
import NoMainteinance from '../ui/NoMaintenance';
import NoNotes from '../ui/NoNotes';
import Jumbotron from '../ui/Jumbotron';
import Loader from '../ui/Loader';

const filters: { value: ListFilter; label: string }[] = [
  { value: 'tutto', label: 'Tutto' },
  { value: 'manutenzioni', label: 'Manutenzioni' },
  { value: 'note', label: 'Note' },
];

function ListCarMaintenance() {
  const [loading, setLoading] = useState(true);
  const fetchMaintenancesData = useFetchMaintenances();
  const fetchNotesData = useFetchNotes();
  const [maintenances, setMaintenances] = useState<Maintenance[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [notesFailed, setNotesFailed] = useState(false);
  const [filter, setFilter] = useState<ListFilter>('tutto');
  const history = useHistory();
  const location = useLocation<{ filter?: ListFilter } | undefined>();

  // Home asks for a filter. The location is new at every visit, so this works again after the user chose another filter.
  // Going back finds the old request in the history: the filter chosen meanwhile stays.
  useEffect(() => {
    if (history.action !== 'POP' && location.pathname === '/list' && location.state?.filter) setFilter(location.state.filter);
  }, [history, location]);

  const fetchMaintenances = useCallback(async () => {
    try {
      setMaintenances(await fetchMaintenancesData());
    } catch (error) {
      console.error('Error fetching maintenances:', error);
    }
  }, [fetchMaintenancesData]);

  const fetchNotes = useCallback(async () => {
    try {
      setNotes(await fetchNotesData());
      setNotesFailed(false);
    } catch (error) {
      console.error('Error fetching notes:', error);
      setNotesFailed(true);
    }
  }, [fetchNotesData]);

  const fetchAll = useCallback(async () => {
    await Promise.all([fetchMaintenances(), fetchNotes()]);
    setLoading(false);
  }, [fetchMaintenances, fetchNotes]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  useIonViewWillEnter(() => {
    fetchAll();
  });

  if (loading) return <Loader />;

  const shownMaintenances = filter === 'note' ? [] : maintenances;
  const shownNotes = filter === 'manutenzioni' ? [] : notes;
  const rows = [
    ...shownMaintenances.map((item) => ({
      time: getStringToDate(item.data).getTime(),
      row: <ListItem key={item._id} maintenance={item} onDelete={fetchMaintenances} />,
    })),
    ...shownNotes.map((item) => ({ time: Date.parse(item.modificato), row: <NoteItem key={item._id} note={item} onDelete={fetchNotes} /> })),
  ].sort((a, b) => b.time - a.time);

  return (
    <IonPage>
      <Header title="Lista">
        <IonToolbar>
          <div className="ion-padding-horizontal">
            {filters.map(({ value, label }) => (
              <IonChip key={value} color="primary" outline={filter !== value} aria-pressed={filter === value} onClick={() => setFilter(value)}>
                {filter === value && <IonIcon icon={checkmark} />}
                <IonLabel>{label}</IonLabel>
              </IonChip>
            ))}
          </div>
        </IonToolbar>
      </Header>
      <IonContent fullscreen className="maintenance-content">
        <Jumbotron>
          {rows.length > 0 ? (
            <IonList inset={true} style={{ backgroundColor: 'transparent' }}>
              {rows.map(({ row }) => row)}
            </IonList>
          ) : (
            <div className="ion-padding">
              {filter !== 'note' && <NoMainteinance />}
              {filter !== 'manutenzioni' && <NoNotes failed={notesFailed} />}
            </div>
          )}
        </Jumbotron>
      </IonContent>
    </IonPage>
  );
}

export default ListCarMaintenance;
