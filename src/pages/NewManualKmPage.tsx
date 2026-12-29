import { useEffect, useState } from 'react';
import { IonContent, IonButton, IonList, IonItem, IonToast, IonInput, IonPage, IonIcon, useIonViewWillLeave, useIonViewWillEnter, IonNote } from '@ionic/react';
import './ItemPage.css';
import DataPickerPopup from '../components/DataPickerPopup';
import { Header } from '../components/Header';
import { Kilometers } from '../types/KilometersType';
import { getDateToString } from '../utils/dateUtils';
import { toResolver } from '../utils/formResolver';
import { kmHelperText, ManualKmData, ManualKmInput, numberToInput, parseManualKm } from '../utils/maintenanceRecord';
import { useKilometersDb } from '../hooks/useDbContext';
import { pencilOutline } from 'ionicons/icons';
import { useForm, Controller, SubmitHandler } from 'react-hook-form';
import { ErrorMessage } from '@hookform/error-message';

const manualKmKey = 'manual-km';

const resolver = toResolver(parseManualKm);

const NewManualKmPage: React.FC = () => {
  const dbKm = useKilometersDb();
  const [isSuccess, setIsSuccess] = useState(false);
  const [rev, setRev] = useState<string>();
  const [loading, setLoading] = useState(true);
  const [refreshCount, setRefreshCount] = useState(0);

  const {
    handleSubmit,
    control,
    formState: { errors },
    reset,
  } = useForm<ManualKmInput, unknown, ManualKmData>({
    defaultValues: {
      km: '0',
      data: getDateToString(),
    },
    resolver,
  });

  useIonViewWillEnter(() => {
    console.log('useIonViewWillEnter');
    setRefreshCount((rc) => rc + 1);
  });

  useEffect(() => {
    dbKm
      .get<Kilometers>(manualKmKey)
      .then((fetched) => {
        setRev(fetched._rev);
        reset({
          km: numberToInput(fetched.km ?? 0),
          data: fetched?.data ?? getDateToString(),
        });
        setLoading(false);
      })
      .catch((error) => {
        console.error('Errore nel recupero item', error);
        setLoading(false);
      });
  }, [dbKm, refreshCount, reset]);

  useIonViewWillLeave(() => {
    reset({
      data: getDateToString(),
      km: '0',
    });
    setRev(undefined);

    setIsSuccess(false);
  });

  if (loading) return <div>Caricamento…</div>;

  const updateManualKm = async (newKm: Kilometers) => {
    try {
      await dbKm.put(newKm);

      setIsSuccess((prevValue) => !prevValue);
    } catch (error) {
      console.error('Error adding Kilometer:', error);
      setIsSuccess(false);
    }
  };

  const onSubmitForm: SubmitHandler<ManualKmData> = async (data) => {
    // _rev is there only when a Manual km was already saved
    await updateManualKm({ _id: manualKmKey, ...(rev && { _rev: rev }), ...data });
  };

  return (
    <IonPage>
      <Header title="KM" />
      <IonContent color="light">
        <form onSubmit={handleSubmit(onSubmitForm)}>
          <IonList inset={true}>
            {/* Data Picker */}
            <IonItem lines="inset" slot="header">
              <Controller
                render={({ field }) => (
                  <DataPickerPopup name="data" title="Scegli data" currentDate={field.value} onChange={(date: Date) => field.onChange(getDateToString(date))} />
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
          </IonList>

          <IonButton type="submit" expand="full" className="ion-margin" disabled={Object.keys(errors).length > 0}>
            <IonIcon slot="icon-only" icon={pencilOutline}></IonIcon>
            Modifica Kilometraggio
          </IonButton>
        </form>

        <IonToast
          isOpen={isSuccess}
          onDidDismiss={() => setIsSuccess((prevValue) => !prevValue)}
          message={isSuccess ? 'Kilometraggio aggiunto con successo!' : 'Errore durante la modifica del Kilometraggio'}
          duration={3000}
          color={isSuccess ? 'success' : 'danger'}
        />
      </IonContent>
    </IonPage>
  );
};

export default NewManualKmPage;
