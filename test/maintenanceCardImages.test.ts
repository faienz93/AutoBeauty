import { describe, it, expect } from 'vitest';
import { useMaintenanceCardBackground } from '../src/hooks/useMaintenanceCardBackground';
import { useMaintenanceCardIcon } from '../src/hooks/useMaitenanceCardIcon';
import { MaintenanceType } from '../src/types/MaintenanceType';

// Cloud restore does not check the type yet, so a card can receive one the app does not know.
const unknownType = 'Freni' as MaintenanceType;

describe('Maintenance card images', () => {
  it('shows the Revisione photo for an unknown type', () => {
    expect(useMaintenanceCardBackground(unknownType)).toContain(
      'car-workshop-unsplash'
    );
  });

  it('shows the generic car icon for an unknown type', () => {
    expect(useMaintenanceCardIcon(unknownType)).toMatch(/\/car\.png/);
  });
});
