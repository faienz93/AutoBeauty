import { useState } from 'react';
import { IonButton, IonContent, IonIcon, IonItem, IonList, IonNote, IonTextarea, IonToast, useIonViewWillLeave } from '@ionic/react';
import { ErrorMessage } from '@hookform/error-message';
import { saveOutline } from 'ionicons/icons';
import { Controller, SubmitHandler, useForm } from 'react-hook-form';
import { useNotesDb } from '../hooks/useDbContext';
import { Note } from '../types/NoteType';
import { getDateToString } from '../utils/dateUtils';
import { toResolver } from '../utils/formResolver';
import { getNewNoteId, NoteInput, noteLengthText, parseNote } from '../utils/noteRecord';
import { UnsavedTextAlert } from './UnsavedTextAlert';

const resolver = toResolver(parseNote);

interface NoteFormProps {
  /** The Note to change. Without it the form writes a new one. */
  note?: Note;
  onSaved?: (note: Note) => void;
}

export const NoteForm = ({ note, onSaved }: NoteFormProps) => {
  const notesDb = useNotesDb();
  const [toast, setToast] = useState<{ id: number; message: string; color: 'success' | 'danger' } | null>(null);
  const {
    handleSubmit,
    control,
    formState: { errors, isDirty, isSubmitting },
    reset,
  } = useForm<NoteInput, unknown, NoteInput>({ values: { testo: note?.testo ?? '' }, resolver });

  useIonViewWillLeave(() => {
    setToast(null);
  });

  const onSubmitForm: SubmitHandler<NoteInput> = async ({ testo }) => {
    try {
      const changed: Note = { _id: note?._id ?? getNewNoteId(), ...(note?._rev && { _rev: note._rev }), testo, modificato: new Date().toISOString() };
      const { rev } = await notesDb.put(changed);
      reset({ testo: note ? testo : '' });
      onSaved?.({ ...changed, _rev: rev });
      setToast({ id: Date.now(), message: 'Nota salvata.', color: 'success' });
    } catch (error) {
      console.error('Error saving note:', error);
      setToast({ id: Date.now(), message: 'Nota non salvata. Il testo è ancora qui: riprova.', color: 'danger' });
    }
  };

  return (
    <IonContent color="light">
      <form onSubmit={handleSubmit(onSubmitForm)}>
        <IonList inset={true}>
          <IonItem>
            <Controller
              render={({ field }) => (
                <IonTextarea
                  label="Nota"
                  labelPlacement="floating"
                  name="testo"
                  rows={8}
                  autoGrow
                  readonly={isSubmitting}
                  value={field.value}
                  onIonInput={(e) => field.onChange(e.detail.value ?? '')}
                  onIonBlur={field.onBlur}
                  placeholder="Scrivi quello che vuoi ricordare della tua auto..."
                  helperText={noteLengthText(field.value)}
                  className={errors.testo ? 'ion-invalid ion-touched' : ''}
                />
              )}
              control={control}
              name="testo"
            />
          </IonItem>
          <ErrorMessage errors={errors} name="testo" as={<IonNote color="danger" style={{ padding: '0 16px', fontSize: '0.8em' }} />} />
        </IonList>

        {note && (
          <IonNote color="medium" className="ion-margin-horizontal">
            Ultima modifica: {getDateToString(new Date(note.modificato))}
          </IonNote>
        )}

        <IonButton type="submit" expand="full" className="ion-margin" disabled={Object.keys(errors).length > 0 || isSubmitting || (!!note && !isDirty)}>
          <IonIcon slot="start" icon={saveOutline} />
          Salva
        </IonButton>
      </form>

      <UnsavedTextAlert unsaved={isDirty} onDiscard={() => reset()} />
      {/* A new element for each message: a toast that is closing would take the next message with it. */}
      <IonToast
        key={toast?.id}
        isOpen={toast !== null}
        onDidDismiss={() => setToast((current) => (current === toast ? null : current))}
        message={toast?.message}
        duration={3000}
        color={toast?.color}
      />
    </IonContent>
  );
};
