import {
  IonContent,
  IonButton,
  IonList,
  IonItem,
  IonInput,
  IonSelect,
  IonTextarea,
  IonNote,
  IonSelectOption,
  useIonViewWillEnter,
  useIonViewWillLeave,
  IonIcon,
} from '@ionic/react';
import DataPickerPopup from '../components/DataPickerPopup';
import { Maintenance, maintenanceTypes } from '../types/MaintenanceType';
import { getDateToString } from '../utils/dateUtils';
import { toResolver } from '../utils/formResolver';
import { MaintenanceData, MaintenanceInput, kmHelperText, numberToInput, parseItalianNumber, parseMaintenance } from '../utils/maintenanceRecord';
import { getUUIDKey } from '../utils/business';
import { useForm, Controller, SubmitHandler } from 'react-hook-form';
import { ErrorMessage } from '@hookform/error-message';
import { add, pencilOutline } from 'ionicons/icons';

// A new cost starts empty, so nobody saves 0 (free or unknown) by accident.
const getInitialState = (editData?: Maintenance): MaintenanceInput => ({
  data: editData?.data ?? getDateToString(),
  km: numberToInput(editData?.km ?? 0),
  costo: editData ? numberToInput(editData.costo) : '',
  tipo: editData?.tipo ?? 'Tagliando',
  note: editData?.note ?? '',
});

const resolver = toResolver(parseMaintenance);

const costHelperText = (text: string) => {
  const cost = parseItalianNumber(text);
  if (cost === undefined) return undefined;
  return `€ ${cost.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: true })}`;
};

interface FormMaintenanceProps {
  editData?: Maintenance;
  children: React.ReactNode;
  onChangeFormSumbission: (event: Maintenance) => void;
}

// REF: https://dev.to/ionic/using-react-hook-form-with-ionic-react-components-update-1463
// REF: https://react-hook-form.com/get-started#IntegratingControlledInputs
export const FormMaintenance = ({ editData, children, onChangeFormSumbission }: FormMaintenanceProps) => {
  const {
    handleSubmit,
    control,
    formState: { errors },
    reset,
  } = useForm<MaintenanceInput, unknown, MaintenanceData>({ defaultValues: getInitialState(editData), resolver });

  useIonViewWillEnter(() => {
    reset(getInitialState(editData));
  }, [editData, reset]);

  useIonViewWillLeave(() => {
    reset(getInitialState());
  });

  const onSubmitForm: SubmitHandler<MaintenanceData> = (data) => {
    onChangeFormSumbission({ _id: editData?._id ?? getUUIDKey(), _rev: editData?._rev, ...data });
  };

  return (
    <IonContent color="light">
      <form onSubmit={handleSubmit(onSubmitForm)}>
        <IonList inset={true}>
          {/* Data Picker */}
          <IonItem lines="inset" slot="header">
            <Controller
              render={({ field }) => (
                <DataPickerPopup
                  name="data"
                  title="Scegli data"
                  currentDate={field.value}
                  onChange={(date: Date) => field.onChange(getDateToString(date))}
                />
              )}
              control={control}
              name="data"
            />
          </IonItem>
          <ErrorMessage errors={errors} name="data" as={<IonNote color="danger" style={{ padding: '0 16px', fontSize: '0.8em' }} />} />

          {/* KM */}
          <IonItem>
            <Controller
              render={({ field }) => (
                <IonInput
                  labelPlacement="floating"
                  label="KM"
                  type="text"
                  inputmode="decimal"
                  name="km"
                  value={field.value}
                  onIonInput={(e) => field.onChange(e.detail.value ?? '')}
                  helperText={kmHelperText(field.value)}
                  className={errors.km ? 'ion-invalid ion-touched' : ''}
                />
              )}
              control={control}
              name="km"
            />
          </IonItem>
          <ErrorMessage errors={errors} name="km" as={<IonNote color="danger" style={{ padding: '0 16px', fontSize: '0.8em' }} />} />

          {/* Costo */}
          <IonItem>
            <Controller
              render={({ field }) => (
                <IonInput
                  labelPlacement="floating"
                  label="Costo (€)"
                  type="text"
                  inputmode="decimal"
                  name="costo"
                  value={field.value}
                  onIonInput={(e) => field.onChange(e.detail.value ?? '')}
                  onIonBlur={field.onBlur}
                  helperText={costHelperText(field.value)}
                  className={errors.costo ? 'ion-invalid ion-touched' : ''}
                />
              )}
              control={control}
              name="costo"
            />
          </IonItem>
          <ErrorMessage errors={errors} name="costo" as={<IonNote color="danger" style={{ padding: '0 16px', fontSize: '0.8em' }} />} />

          {/* Tipo */}
          <IonItem lines="inset" slot="header">
            <Controller
              render={({ field }) => (
                <IonSelect
                  labelPlacement="floating"
                  label="Tipo Manutenzione"
                  aria-label="Tipo Manutenzione"
                  interface="action-sheet"
                  placeholder="Seleziona tipo di manutenzione"
                  name="tipo"
                  value={field.value}
                  onIonChange={(e) => field.onChange(e.detail.value)}
                  onIonBlur={field.onBlur}
                  className={errors.tipo ? 'ion-invalid ion-touched' : ''}>
                  {maintenanceTypes.map((type) => (
                    <IonSelectOption key={type} value={type}>
                      {type}
                    </IonSelectOption>
                  ))}
                </IonSelect>
              )}
              control={control}
              name="tipo"
            />
          </IonItem>
          <ErrorMessage errors={errors} name="tipo" as={<IonNote color="danger" style={{ padding: '0 16px', fontSize: '0.8em' }} />} />
        </IonList>

        <IonNote color="medium" class="ion-margin-horizontal">
          Aggiungi eventuali note.
        </IonNote>

        <IonList inset={true}>
          <IonItem>
            <Controller
              render={({ field }) => (
                <IonTextarea
                  label="Commento"
                  labelPlacement="floating"
                  name="note"
                  rows={5}
                  value={field.value}
                  onIonChange={field.onChange}
                  onIonInput={(e) => {
                    field.onChange(e.target.value);
                  }}
                  onIonBlur={field.onBlur}
                  placeholder="Inserisci eventuali note o commenti..."
                  helperText={field.value ? `${field.value.length}/100 caratteri` : '0/100 caratteri'}
                  className={errors.note ? 'ion-invalid ion-touched' : ''}
                />
              )}
              control={control}
              name="note"
            />
          </IonItem>
          <ErrorMessage errors={errors} name="note" as={<IonNote color="danger" style={{ padding: '0 16px', fontSize: '0.8em' }} />} />
        </IonList>

        <IonButton type="submit" expand="full" className="ion-margin" disabled={Object.keys(errors).length > 0}>
          <IonIcon slot="icon-only" icon={editData ? pencilOutline : add}></IonIcon>
          {editData ? 'Modifica Manutenzione' : 'Aggiungi Manutenzione'}
        </IonButton>
      </form>

      {children}
    </IonContent>
  );
};
