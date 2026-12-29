import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { FormMaintenance } from '../src/components/FormMaintenance';
import { Maintenance } from '../src/types/MaintenanceType';

const renderForm = (editData?: Maintenance) => {
  const onSave = vi.fn();
  const { container } = render(
    <FormMaintenance editData={editData} onChangeFormSumbission={onSave}>
      <></>
    </FormMaintenance>
  );
  const field = (name: string) =>
    container.querySelector(`ion-input[name="${name}"]`) as HTMLIonInputElement;
  const type = (name: string, value: string) =>
    fireEvent(field(name), new CustomEvent('ionInput', { detail: { value } }));
  const leave = (name: string) =>
    fireEvent(field(name), new CustomEvent('ionBlur'));
  const submit = () => fireEvent.submit(container.querySelector('form')!);
  return { onSave, field, type, leave, submit };
};

describe('FormMaintenance', () => {
  beforeEach(() => vi.spyOn(console, 'error').mockImplementation(() => {}));
  afterEach(() => vi.restoreAllMocks());

  it('saves a cost of 15000 as 15000, even after going back to the field', async () => {
    const { onSave, field, type, leave, submit } = renderForm();
    type('km', '80.000');
    type('costo', '15000');
    leave('costo');
    leave('costo');
    expect(field('costo').value).toBe('15000');
    submit();
    await waitFor(() =>
      expect(onSave).toHaveBeenCalledWith(
        expect.objectContaining({ km: 80000, costo: 15000, tipo: 'Tagliando' })
      )
    );
  });

  it('starts with an empty cost and refuses to save without it', async () => {
    const { onSave, field, type, submit } = renderForm();
    expect(field('costo').value).toBe('');
    type('km', '100');
    submit();
    expect(await screen.findByText(/Scrivi il costo/)).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
  });

  it('keeps id, revision and values when a saved maintenance is submitted unchanged', async () => {
    const saved: Maintenance = {
      _id: 'mnt-1',
      _rev: '2-b',
      data: '10 mag 2025',
      km: 83938.5,
      costo: 1234.5,
      tipo: 'Gomme',
      note: 'x'
    };
    const { onSave, submit } = renderForm(saved);
    submit();
    await waitFor(() => expect(onSave).toHaveBeenCalledWith(saved));
  });
});
