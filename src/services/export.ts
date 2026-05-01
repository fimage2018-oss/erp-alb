/**
 * Export Service
 * Handles all export functionality (Excel, PDF, etc)
 */

export const exportService = {
  /**
   * Export table data to Excel
   * @param data - Array of objects to export
   * @param filename - Output filename
   * @param headers - Column headers (optional, defaults to object keys)
   */
  toExcel: (data: any[], filename: string, headers?: Record<string, string>) => {
    try {
      const headers_list = headers || (data.length > 0 ? Object.keys(data[0]) : []);
      
      const csv = [
        Object.values(headers_list).join(','),
        ...data.map(row =>
          Object.keys(headers_list || row).map(key => {
            const value = row[key];
            if (value === null || value === undefined) return '';
            if (typeof value === 'string' && value.includes(',')) {
              return `"${value}"`;
            }
            return value;
          }).join(',')
        ),
      ].join('\n');

      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `${filename}-${new Date().toISOString().split('T')[0]}.csv`;
      link.click();
      URL.revokeObjectURL(link.href);
    } catch (error) {
      console.error('Export to Excel failed:', error);
      throw error;
    }
  },

  /**
   * Export table to PDF (trigger print dialog)
   */
  toPDF: (filename: string) => {
    try {
      const originalTitle = document.title;
      document.title = filename;
      window.print();
      document.title = originalTitle;
    } catch (error) {
      console.error('Export to PDF failed:', error);
      throw error;
    }
  },

  /**
   * Export JSON data
   */
  toJSON: (data: any, filename: string) => {
    try {
      const json = JSON.stringify(data, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `${filename}-${new Date().toISOString().split('T')[0]}.json`;
      link.click();
      URL.revokeObjectURL(link.href);
    } catch (error) {
      console.error('Export to JSON failed:', error);
      throw error;
    }
  },
};

export default exportService;
