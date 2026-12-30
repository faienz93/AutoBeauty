import { IonButton, IonCard, IonCardContent, IonCardHeader, IonCardSubtitle, IonCardTitle, IonIcon, IonThumbnail } from '@ionic/react';
import { documentTextOutline } from 'ionicons/icons';
import { useHistory } from 'react-router-dom';
import { colors } from '../types/Color';
import { ListFilter } from '../types/ListFilter';
import { Note } from '../types/NoteType';
import '../ui/CardMaitenanceDetail.css';
import { firstLines, notePaper, notePaperShadow } from '../ui/notePaper';
import { getDateToString } from '../utils/dateUtils';

/** The most recently changed Note on Home. A tap opens it, like the status cards. */
export const LastNoteCard = ({ note, total }: { note: Note; total: number }) => {
  const history = useHistory();
  const notesOnly: { filter: ListFilter } = { filter: 'note' };

  return (
    <div style={{ position: 'relative', zIndex: 2, ...notePaperShadow }}>
      <IonCard className="my-ion-card" data-clickable="true" style={notePaper} onClick={() => history.push(`/newItem/note/${note._id}`)}>
        <IonThumbnail className="header-icon">
          <IonIcon icon={documentTextOutline} style={{ width: '100%', height: '100%' }} />
        </IonThumbnail>
        <IonCardHeader>
          <IonCardTitle className="my-ion-card-title">Ultima nota</IonCardTitle>
          <IonCardSubtitle className="my-ion-card-subtitle">{getDateToString(new Date(note.modificato))}</IonCardSubtitle>
        </IonCardHeader>
        <IonCardContent className="my-ion-card-content">
          <span style={{ ...firstLines(3), color: colors.dark }}>{note.testo}</span>
          <IonButton
            fill="clear"
            size="small"
            style={{ alignSelf: 'flex-start', marginLeft: '-8px' }}
            onClick={(event) => {
              event.stopPropagation();
              history.push('/list', notesOnly);
            }}>
            Vedi tutte ({total})
          </IonButton>
        </IonCardContent>
      </IonCard>
    </div>
  );
};
