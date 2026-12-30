import { useCallback, useEffect, useState } from 'react';
import { IonContent, IonPage, useIonViewWillEnter } from '@ionic/react';
import { RouteComponentProps } from 'react-router-dom';
import { Header } from '../components/Header';
import { NoteForm } from '../components/NoteForm';
import { useNotesDb } from '../hooks/useDbContext';
import { Note } from '../types/NoteType';

const UpdateNote: React.FC<RouteComponentProps<{ id: string }>> = ({ match }) => {
  const notesDb = useNotesDb();
  const id = match.params.id;
  const [note, setNote] = useState<Note | null>(null);
  const [loading, setLoading] = useState(true);

  const loadNote = useCallback(async () => {
    try {
      setNote(await notesDb.get<Note>(id));
    } catch (error) {
      console.error('Error loading note:', error);
      setNote(null);
    } finally {
      setLoading(false);
    }
  }, [notesDb, id]);

  useEffect(() => {
    loadNote();
  }, [loadNote]);

  // The page stays alive behind the other tabs, where the Note can change or go away.
  useIonViewWillEnter(() => {
    loadNote();
  }, [loadNote]);

  return (
    <IonPage>
      <Header title="Modifica Nota" />
      {note ? (
        <NoteForm note={note} onSaved={setNote} />
      ) : (
        <IonContent color="light" className="ion-padding">
          {loading ? 'Caricamento…' : 'Nota non trovata'}
        </IonContent>
      )}
    </IonPage>
  );
};

export default UpdateNote;
