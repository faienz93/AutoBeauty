import { MaintenanceType } from '../types/MaintenanceType';
import carWorkshop from '../assets/car-workshop-unsplash.jpg';
import carMaintenance from '../assets/car-maintenance-unsplash.jpg';
import tyreMaintenance from '../assets/tire-maintenance-unsplash.jpg';

export const useMaintenanceCardBackground = (maintenanceType: MaintenanceType) => {
  switch (maintenanceType) {
    case 'Tagliando':
      return carMaintenance;
    case 'Gomme':
      return tyreMaintenance;
    case 'Revisione':
    default:
      return carWorkshop;
  }
};
