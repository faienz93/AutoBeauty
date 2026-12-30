import { useCallback, useEffect, useState } from 'react';
import {
  IonButton,
  IonContent,
  IonIcon,
  IonItem,
  IonList,
  IonNote,
  IonSelect,
  IonSelectOption,
  IonToast,
  useIonViewWillEnter,
  useIonViewWillLeave,
} from '@ionic/react';
import { ErrorMessage } from '@hookform/error-message';
import { saveOutline, trashOutline } from 'ionicons/icons';
import { Controller, SubmitHandler, useForm } from 'react-hook-form';
import { useDueDatesDb } from '../hooks/useDbContext';
import { useFetchDueDates } from '../hooks/useFetchDueDates';
import { DueDate, DueDateType, dueDateTypes } from '../types/DueDateType';
import { DueDateNoticeDays } from '../utils/business';
import { getDateToString } from '../utils/dateUtils';
import { DueDateData, DueDateInput, fromDay, getDueDateId, parseDueDate, toDay } from '../utils/dueDateRecord';
import { toResolver } from '../utils/formResolver';
import { AlertConfirmation } from './AlertConfirmation';
import DataPickerPopup from './DataPickerPopup';

const resolver = toResolver(parseDueDate);

const YEARS_AHEAD = 10;

const findDueDate = (dueDates: DueDate[], type: string) => dueDates.find(({ tipo }) => tipo === type);

/** Writes, changes and deletes the due date of the chosen type. A type that already has a date shows it. */
export const DueDateForm = ({ initialType = 'Bollo' }: { initialType?: DueDateType }) => {
  const dueDatesDb = useDueDatesDb();
  const fetchDueDates = useFetchDueDates();
  const [dueDates, setDueDates] = useState<DueDate[]>([]);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [toast, setToast] = useState<{ id: number; message: string; color: 'success' | 'danger' } | null>(null);
  const {
    handleSubmit,
    control,
    formState: { errors, isSubmitting, dirtyFields },
    getFieldState,
    getValues,
    reset,
    setValue,
    watch,
  } = useForm<DueDateInput, unknown, DueDateData>({ defaultValues: { tipo: initialType, scadenza: '' }, resolver });

  const type = watch('tipo');
  const saved = findDueDate(dueDates, type);

  const loadDueDates = useCallback(async () => {
    try {
      const found = await fetchDueDates();
      setDueDates(found);
      const { tipo } = getValues();
      // A date that the user is choosing stays.
      if (!getFieldState('scadenza').isDirty) reset({ tipo, scadenza: findDueDate(found, tipo)?.scadenza ?? '' });
    } catch (error) {
      console.error('Error loading due dates:', error);
    }
  }, [fetchDueDates, getFieldState, getValues, reset]);

  useEffect(() => {
    loadDueDates();
  }, [loadDueDates]);

  // The page stays alive behind the other tabs, where the due dates can change or go away.
  useIonViewWillEnter(() => {
    loadDueDates();
  }, [loadDueDates]);

  useIonViewWillLeave(() => {
    setToast(null);
    // Otherwise a tap on the card of a type could show the type chosen on the last visit.
    reset({ tipo: initialType, scadenza: '' });
  }, [initialType, reset]);

  const changeType = (tipo: string) => {
    const existing = findDueDate(dueDates, tipo);
    // Only a date chosen before the type goes with it: the changed date of a saved type stays its own.
    if (!existing && !saved && dirtyFields.scadenza) setValue('tipo', tipo);
    else reset({ tipo, scadenza: existing?.scadenza ?? '' });
  };

  const onSubmitForm: SubmitHandler<DueDateData> = async (data) => {
    try {
      const changed: DueDate = { _id: getDueDateId(data.tipo), ...(saved?._rev && { _rev: saved._rev }), ...data };
      const { rev } = await dueDatesDb.put(changed);
      setDueDates((current) => [...current.filter(({ tipo }) => tipo !== data.tipo), { ...changed, _rev: rev }]);
      reset(data);
      setToast({ id: Date.now(), message: 'Scadenza salvata.', color: 'success' });
    } catch (error) {
      console.error('Error saving due date:', error);
      setToast({ id: Date.now(), message: 'Scadenza non salvata. La data è ancora qui: riprova.', color: 'danger' });
    }
  };

  const handleDelete = async (deleted: DueDate) => {
    try {
      await dueDatesDb.remove(deleted);
      setDueDates((current) => current.filter(({ tipo }) => tipo !== deleted.tipo));
      reset({ tipo: deleted.tipo, scadenza: '' });
      setToast({ id: Date.now(), message: 'Scadenza eliminata.', color: 'success' });
    } catch (error) {
      console.error('Error deleting due date:', error);
      setToast({ id: Date.now(), message: 'Scadenza non eliminata. Riprova.', color: 'danger' });
    }
  };

  return (
    <IonContent color="light">
      <form onSubmit={handleSubmit(onSubmitForm)}>
        <IonList inset={true}>
          <IonItem>
            <Controller
              render={({ field }) => (
                <IonSelect
                  labelPlacement="floating"
                  label="Tipo Scadenza"
                  aria-label="Tipo Scadenza"
                  interface="action-sheet"
                  name="tipoScadenza"
                  value={field.value}
                  onIonChange={(e) => changeType(e.detail.value)}
                  onIonBlur={field.onBlur}>
                  {dueDateTypes.map((name) => (
                    <IonSelectOption key={name} value={name}>
                      {name}
                    </IonSelectOption>
                  ))}
                </IonSelect>
              )}
              control={control}
              name="tipo"
            />
          </IonItem>

          <IonItem>
            <Controller
              render={({ field }) => (
                <DataPickerPopup
                  name="scadenza"
                  title="Scade il"
                  currentDate={field.value && getDateToString(fromDay(field.value))}
                  selectedDay={field.value || undefined}
                  max={String(new Date().getFullYear() + YEARS_AHEAD)}
                  onChange={(date: Date) => field.onChange(toDay(date))}
                />
              )}
              control={control}
              name="scadenza"
            />
          </IonItem>
          <ErrorMessage errors={errors} name="scadenza" as={<IonNote color="danger" style={{ padding: '0 16px', fontSize: '0.8em' }} />} />
        </IonList>

        <IonNote color="medium" className="ion-margin-horizontal">
          L'avviso compare in Home {DueDateNoticeDays} giorni prima.
        </IonNote>

        <IonButton type="submit" expand="full" className="ion-margin" disabled={Object.keys(errors).length > 0 || isSubmitting}>
          <IonIcon slot="start" icon={saveOutline} />
          Salva
        </IonButton>
        {saved && (
          <IonButton expand="full" color="danger" className="ion-margin" disabled={isSubmitting} onClick={() => setConfirmDelete(true)}>
            <IonIcon slot="start" icon={trashOutline} />
            Elimina scadenza
          </IonButton>
        )}
      </form>

      <AlertConfirmation
        msg={`Sei sicuro di voler eliminare la scadenza ${type}?`}
        trigger="delete-due-date"
        isOpen={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => saved && handleDelete(saved)}
      />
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
