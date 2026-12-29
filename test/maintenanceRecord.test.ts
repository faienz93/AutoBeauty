import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  MaintenanceInput,
  numberToInput,
  parseItalianNumber,
  parseMaintenance,
  parseManualKm
} from '../src/utils/maintenanceRecord';

const valid: MaintenanceInput = {
  data: '10 mag 2025',
  km: '80000',
  costo: '45,50',
  tipo: 'Gomme',
  note: ''
};
const errorsFor = (change: Partial<MaintenanceInput>) => {
  const result = parseMaintenance({ ...valid, ...change });
  return result.ok ? {} : result.errors;
};
const valueFor = (change: Partial<MaintenanceInput>) => {
  const result = parseMaintenance({ ...valid, ...change });
  if (!result.ok) throw new Error(JSON.stringify(result.errors));
  return result.value;
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 29, 9, 0));
});
afterEach(() => {
  vi.useRealTimers();
});

describe('parseItalianNumber', () => {
  it.each([
    ['1500', 1500],
    ['1.500', 1500],
    ['1.234,56', 1234.56],
    ['1.234.567', 1234567],
    ['45,50', 45.5],
    ['45.50', 45.5],
    [' 45,5 ', 45.5],
    ['0', 0],
    ['015.000', 15000], // typed after the 0 the km field starts with
    ['015000', 15000]
  ])('reads %s', (text, expected) => {
    expect(parseItalianNumber(text)).toBe(expected);
  });

  it.each([
    '',
    'abc',
    '45,505',
    '1234.567',
    '0.500',
    '1,234.56',
    '-5',
    '1e3',
    '45 €'
  ])('refuses "%s"', (text) => {
    expect(parseItalianNumber(text)).toBeUndefined();
  });

  it.each([1500, 15000, 45.5, 1234.56, 0])(
    'reads back the saved number %s',
    (value) => {
      expect(parseItalianNumber(numberToInput(value))).toBe(value);
      expect(parseItalianNumber(String(value))).toBe(value);
    }
  );
});

describe('parseMaintenance', () => {
  it('returns the record ready to save', () => {
    expect(valueFor({})).toEqual({
      data: '10 mag 2025',
      km: 80000,
      costo: 45.5,
      tipo: 'Gomme',
      note: ''
    });
  });

  it.each([
    '10 mag 2025',
    '10 MAG 2025',
    '10/05/25',
    '10/05/2025',
    '2025-05-10'
  ])('accepts the date %s', (data) => {
    expect(valueFor({ data }).data).toBe('10 mag 2025');
  });

  it.each(['45/13/2025', '31/02/2025', '10 xyz 2025', '2025-13-01', 'ieri'])(
    'refuses the date %s',
    (data) => {
      expect(errorsFor({ data })).toEqual({ data: 'La data non è valida' });
    }
  );

  it('accepts today and refuses tomorrow', () => {
    expect(valueFor({ data: '29/12/2026' }).data).toBe('29 dic 2026');
    expect(errorsFor({ data: '30/12/2026' })).toEqual({
      data: 'La data non può essere nel futuro'
    });
  });

  it.each(['1', '999999', '83938,5'])('accepts %s km', (km) => {
    expect(errorsFor({ km })).toEqual({});
  });

  it.each(['', '0', '1000000', 'tanti', '83938,512'])(
    'refuses "%s" km',
    (km) => {
      expect(errorsFor({ km })).toHaveProperty('km');
    }
  );

  it('accepts a cost of 0 but not a missing one', () => {
    expect(valueFor({ costo: '0' }).costo).toBe(0);
    expect(errorsFor({ costo: '' })).toHaveProperty('costo');
    expect(errorsFor({ costo: '1000000' })).toHaveProperty('costo');
  });

  it('ignores letter case in the type and saves the standard spelling', () => {
    expect(valueFor({ tipo: 'GOMME' }).tipo).toBe('Gomme');
    expect(valueFor({ tipo: 'tagliando' }).tipo).toBe('Tagliando');
  });

  it.each(['Freni', ' Gomme', ''])('refuses the type "%s"', (tipo) => {
    expect(errorsFor({ tipo })).toHaveProperty('tipo');
  });

  it('limits the note to 100 characters', () => {
    expect(errorsFor({ note: 'a'.repeat(100) })).toEqual({});
    expect(errorsFor({ note: 'a'.repeat(101) })).toHaveProperty('note');
  });

  it('reports every wrong field at once', () => {
    expect(
      Object.keys(errorsFor({ data: '', km: '', costo: '', tipo: '' }))
    ).toEqual(['data', 'km', 'costo', 'tipo']);
  });
});

describe('parseManualKm', () => {
  it('uses the same date and km rules', () => {
    expect(parseManualKm({ data: '10/05/25', km: '83.938,5' })).toEqual({
      ok: true,
      value: { data: '10 mag 2025', km: 83938.5 }
    });
    expect(parseManualKm({ data: '45/13/2025', km: '0' })).toEqual({
      ok: false,
      errors: {
        data: 'La data non è valida',
        km: 'I KM devono essere almeno 1'
      }
    });
  });
});
