import { KeyboardEvent, memo, useState } from 'react';
import { IonButton, IonIcon, IonItem, IonLabel, IonText, IonToast } from '@ionic/react';
import { documentTextOutline, pencil, trashOutline } from 'ionicons/icons';
import { useHistory } from 'react-router-dom';
import { useNotesDb } from '../hooks/useDbContext';
import { colors } from '../types/Color';
import { emojisIcon } from '../types/Icon';
import { Note } from '../types/NoteType';
import { firstLines, notePaper, notePaperShadow } from '../ui/notePaper';
import { getDateToString } from '../utils/dateUtils';
import { AlertConfirmation } from './AlertConfirmation';
import './ListItem.css';

interface NoteItemProps {
  note: Note;
  onDelete: () => void;
}

/** A Note in Lista: a tap shows the whole text in place. */
export const NoteItem = memo(({ note, onDelete }: NoteItemProps) => {
  const notesDb = useNotesDb();
  const history = useHistory();
  const [isOpen, setIsOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteFailed, setDeleteFailed] = useState(false);

  const handleTap = () => {
    // Selecting the text to copy it ends with a click too.
    if (window.getSelection()?.toString()) return;
    setIsOpen(!isOpen);
  };

  const handleKey = (event: KeyboardEvent) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    setIsOpen(!isOpen);
  };

  const handleDelete = async () => {
    try {
      await notesDb.remove(note);
      onDelete();
    } catch (error) {
      console.error('Error deleting note:', error);
      setDeleteFailed(true);
    }
  };

  return (
    <div style={notePaperShadow}>
      <IonItem className="maintenance-list" lines="none" style={notePaper}>
        <IonIcon slot="start" icon={documentTextOutline} color="primary" style={{ fontSize: '40px', width: '56px', marginInlineEnd: '16px' }} />
        <IonLabel>
          <div role="button" tabIndex={0} aria-expanded={isOpen} onClick={handleTap} onKeyDown={handleKey}>
            <h2>Nota</h2>
            <IonText>
              <p>
                {emojisIcon.calendar}
                {getDateToString(new Date(note.modificato))}
              </p>
            </IonText>
            <p
              style={{
                ...(isOpen ? { whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', userSelect: 'text', WebkitUserSelect: 'text' } : firstLines(4)),
                color: colors.dark,
              }}>
              {note.testo}
            </p>
          </div>
        </IonLabel>

        <div slot="end" className="maintenance-buttons">
          <IonButton fill="clear" size="small" aria-label="Modifica nota" onClick={() => history.push(`/newItem/note/${note._id}`)}>
            <IonIcon icon={pencil} color="primary" />
          </IonButton>
          <IonButton fill="clear" size="small" aria-label="Elimina nota" id={`delete-alert-${note._id}`} onClick={() => setConfirmDelete(true)}>
            <IonIcon icon={trashOutline} color="danger" />
          </IonButton>
        </div>
      </IonItem>

      <AlertConfirmation
        trigger={`delete-alert-${note._id}`}
        msg="Sei sicuro di voler eliminare questa nota?"
        isOpen={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={handleDelete}
      />
      <IonToast isOpen={deleteFailed} onDidDismiss={() => setDeleteFailed(false)} message="Nota non eliminata. Riprova." duration={3000} color="danger" />
    </div>
  );
});
