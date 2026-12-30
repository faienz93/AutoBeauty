import { calendarOutline, shieldCheckmarkOutline } from 'ionicons/icons';
import { useHistory } from 'react-router-dom';
import { DueDate, DueDateType } from '../types/DueDateType';
import { CardMaitenanceDetail } from '../ui/CardMaitenanceDetail';
import { isDueDateNear } from '../utils/business';
import { getDateToString } from '../utils/dateUtils';
import { fromDay } from '../utils/dueDateRecord';

const icons: Record<DueDateType, string> = { Bollo: calendarOutline, Assicurazione: shieldCheckmarkOutline };

/** A due date on Home. A tap opens it, like the status cards. */
export const DueDateCard = ({ dueDate }: { dueDate: DueDate }) => {
  const history = useHistory();

  return (
    <CardMaitenanceDetail
      title={dueDate.tipo}
      subtitle={`Scade il ${getDateToString(fromDay(dueDate.scadenza))}`}
      layout={{ icon: { ionIcon: icons[dueDate.tipo] } }}
      status={isDueDateNear(dueDate.scadenza) ? 'urgent' : 'up-to-date'}
      onEdit={() => history.push(`/newItem/dueDate/${dueDate._id}`)}
    />
  );
};
