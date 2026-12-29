/* eslint-disable @typescript-eslint/no-explicit-any */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CsvService } from '../src/services/csv/csvParser';
import Papa from 'papaparse';

// Mock di PapaParse
vi.mock('papaparse');

describe('CsvService', () => {
  let service: CsvService<any>;

  beforeEach(() => {
    service = new CsvService();
    vi.clearAllMocks();
  });

  describe('exportCsvWithBlob', () => {
    it('should export data to CSV Blob successfully', () => {
      const mockData = [
        { name: 'John', age: 30 },
        { name: 'Jane', age: 25 }
      ];
      const headers = ['name', 'age'];
      const mockCsvString = 'name|age\nJohn|30\nJane|25';

      vi.mocked(Papa.unparse).mockReturnValue(mockCsvString);

      const result = service.exportCsvWithBlob(mockData, headers);

      expect(result).toBeInstanceOf(Blob);
      expect(result.type).toBe('text/csv;charset=utf-8;');
      expect(Papa.unparse).toHaveBeenCalledWith(mockData, {
        delimiter: '|',
        header: true,
        columns: headers
      });
    });

    it('should handle empty data array for blob export', () => {
      const mockData: any[] = [];
      const headers = ['name', 'age'];
      const mockCsvString = 'name|age';

      vi.mocked(Papa.unparse).mockReturnValue(mockCsvString);

      const result = service.exportCsvWithBlob(mockData, headers);

      expect(result).toBeInstanceOf(Blob);
      expect(Papa.unparse).toHaveBeenCalledWith(mockData, {
        delimiter: '|',
        header: true,
        columns: headers
      });
    });

    it('should throw error when unparse fails', () => {
      const mockData = [{ name: 'John' }];
      const headers = ['name'];

      vi.mocked(Papa.unparse).mockImplementation(() => {
        throw new Error('Unparse error');
      });

      expect(() => service.exportCsvWithBlob(mockData, headers)).toThrow(
        'Unparse error'
      );
    });
  });

  describe('exportCsv', () => {
    it('should export data to CSV string successfully', () => {
      const mockData = [
        { name: 'John', age: 30 },
        { name: 'Jane', age: 25 }
      ];
      const headers = ['name', 'age'];
      const mockCsvString = 'name|age\nJohn|30\nJane|25';

      vi.mocked(Papa.unparse).mockReturnValue(mockCsvString);

      const result = service.exportCsv(mockData, headers);

      expect(result).toBe(mockCsvString);
      expect(Papa.unparse).toHaveBeenCalledWith(mockData, {
        delimiter: '|',
        header: true,
        columns: headers
      });
    });

    it('should throw error when unparse fails', () => {
      const mockData = [{ name: 'John' }];
      const headers = ['name'];

      vi.mocked(Papa.unparse).mockImplementation(() => {
        throw new Error('Unparse error');
      });

      expect(() => service.exportCsv(mockData, headers)).toThrow(
        'Unparse error'
      );
    });

    it('should handle empty data array', () => {
      const mockData: any[] = [];
      const headers = ['name', 'age'];
      const mockCsvString = 'name|age\n';

      vi.mocked(Papa.unparse).mockReturnValue(mockCsvString);

      const result = service.exportCsv(mockData, headers);

      expect(result).toBe(mockCsvString);
    });
  });
});
