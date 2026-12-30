import Papa from 'papaparse';

/** The `tipo` of the CSV row that holds the Manual km instead of a Maintenance. */
export const MANUAL_KM_ROW_TYPE = 'KM manuale';

export class CsvService<T> {
  exportCsvWithBlob(data: T[], header: string[]): Blob {
    try {
      const csv = Papa.unparse(data, {
        delimiter: '|',
        header: true,
        columns: header,
      });
      const csvData = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      return csvData;
    } catch (error) {
      console.error('Errore esportazione:', error);
      throw error;
    }
  }

  exportCsv(data: T[], header: string[]): string {
    try {
      const csv = Papa.unparse(data, {
        delimiter: '|',
        header: true,
        columns: header,
      });

      return csv;
    } catch (error) {
      console.error('Errore esportazione:', error);
      throw error;
    }
  }
}
