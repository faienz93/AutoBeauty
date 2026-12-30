import { useId } from 'react';
import { IonInput, IonDatetime, IonPopover, IonContent } from '@ionic/react';

interface DataPickerPopouProps {
  name: string;
  title: string;
  currentDate: string;
  /** The day that the calendar opens on, as `YYYY-MM-DD`. Without it the calendar opens on today. */
  selectedDay?: string;
  /** The last year or day that can be chosen. Without it the list of years stops at the current one. */
  max?: string;
  onChange(newValue: Date): void;
}
// https://www.damirscorner.com/blog/posts/20220107-DatePickerPopupInIonic6.html
const DataPickerPopup: React.FC<DataPickerPopouProps> = ({ name, title, currentDate, selectedDay, max, onChange }) => {
  // Each field opens its own calendar, also when a page has more than one.
  const triggerId = useId();

  const handleDateChange = (isoDate: string | string[] | null | undefined) => {
    if (!isoDate) {
      return;
    }

    const value = Array.isArray(isoDate) ? isoDate[0] : isoDate;

    const date = new Date(value);

    if (isNaN(date.getTime())) {
      return;
    }

    onChange(date);
  };
  return (
    <>
      <IonInput name={name} label={title} value={currentDate} id={triggerId} className="ion-text-end"></IonInput>
      <IonPopover trigger={triggerId} side="bottom" alignment="center" triggerAction="click">
        <IonContent class="ion-padding">
          {/* <IonDatetime presentation="date" onIonChange={(e) => onChange('data', e.detail.value)}></IonDatetime> */}
          <IonDatetime presentation="date" value={selectedDay} max={max} onIonChange={(e) => handleDateChange(e.detail.value)}></IonDatetime>
        </IonContent>
      </IonPopover>
    </>
  );
};

export default DataPickerPopup;
