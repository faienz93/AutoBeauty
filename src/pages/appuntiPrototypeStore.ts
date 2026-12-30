// PROTOTYPE, throwaway: fake Appunti shared by the pages, in memory only. See issue 27.
import { useSyncExternalStore } from 'react';
import { Maintenance } from '../types/MaintenanceType';

export type Appunto = { id: number; testo: string; modificato: Date; fissato: boolean };

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000);

export const fakeAppunti: Appunto[] = [
  { id: 1, testo: 'Rumore dalla ruota anteriore destra sopra i 90 km/h. Farlo sentire al gommista.', modificato: daysAgo(1), fissato: false },
  { id: 2, testo: 'Pressione gomme\nAnteriori 2,3\nPosteriori 2,1\nA pieno carico 2,6 / 2,8', modificato: daysAgo(12), fissato: true },
  { id: 3, testo: 'Olio 5W-30', modificato: daysAgo(30), fissato: false },
  {
    id: 4,
    testo:
      'Officina di fiducia: chiedere di Paolo, aperta anche il sabato mattina.\n\n' +
      "L'ultima volta ha detto che le pastiglie posteriori arrivano ancora a circa 20.000 km, poi vanno cambiate insieme ai dischi. ".repeat(4) +
      '\n\nPortare il libretto e il codice della radio, perché quando stacca la batteria si blocca.',
    modificato: daysAgo(75),
    fissato: false,
  },
  { id: 5, testo: 'Lampadina anabbagliante: H7 55W. Per cambiarla bisogna togliere il coperchio dietro al faro.', modificato: daysAgo(140), fissato: false },
  { id: 6, testo: 'Provare <b>tergicristalli</b> da 60 cm + 40 cm', modificato: daysAgo(210), fissato: false },
];

/** Shown in variant D only when the browser holds no Maintenance, so the mixed list can be judged. Never saved. */
export const fakeMaintenances: Maintenance[] = [
  { _id: 'mnt-fake-1', data: '10 dic 2026', km: 62400, costo: 320, tipo: 'Gomme', note: 'Invernali' },
  { _id: 'mnt-fake-2', data: '15 set 2026', km: 58100, costo: 210, tipo: 'Tagliando', note: 'Olio e filtri' },
  { _id: 'mnt-fake-3', data: '20 mag 2024', km: 31000, costo: 79, tipo: 'Revisione' },
];

const KEY = 'appunti-prototype-variant';

type State = { variant: string | null; appunti: Appunto[]; canPin: boolean; homeTop: boolean };
let state: State = { variant: import.meta.env.DEV ? sessionStorage.getItem(KEY) : null, appunti: fakeAppunti, canPin: true, homeTop: true };
const listeners = new Set<() => void>();

export const setPrototype = (change: Partial<State>) => {
  state = { ...state, ...change };
  if (state.variant) sessionStorage.setItem(KEY, state.variant);
  else sessionStorage.removeItem(KEY);
  listeners.forEach((listener) => listener());
};

export const usePrototype = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state,
  );

export const saveAppunto = (id: number | null, testo: string) =>
  setPrototype({
    appunti:
      id === null
        ? [...state.appunti, { id: Date.now(), testo, modificato: new Date(), fissato: false }]
        : state.appunti.map((a) => (a.id === id ? { ...a, testo, modificato: new Date() } : a)),
  });
export const removeAppunto = (id: number) => setPrototype({ appunti: state.appunti.filter((a) => a.id !== id) });
export const togglePin = (id: number) => setPrototype({ appunti: state.appunti.map((a) => (a.id === id ? { ...a, fissato: !a.fissato } : a)) });
export const withFakes = (maintenances: Maintenance[]) => (state.variant === 'D' && maintenances.length === 0 ? fakeMaintenances : maintenances);
