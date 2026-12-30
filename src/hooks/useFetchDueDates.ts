import { useCallback } from 'react';
import { readDueDates } from '../services/database/dueDates';
import { DueDate } from '../types/DueDateType';
import { useDueDatesDb } from './useDbContext';

export const useFetchDueDates = (): (() => Promise<DueDate[]>) => {
  const dueDatesDb = useDueDatesDb();
  return useCallback(() => readDueDates(dueDatesDb), [dueDatesDb]);
};
