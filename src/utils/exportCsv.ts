// src/utils/exportCsv.ts
export function exportToCsv(filename: string, rows: Record<string, unknown>[]): void {
    if (!rows || rows.length === 0) {
        alert('No data available to export');
        return;
    }

    const headers = Object.keys(rows[0]);
    const csvRows = [
        headers.join(','),
        ...rows.map((row) =>
            headers
                .map((field) => {
                    const value = row[field] ?? '';
                    const stringValue = String(value).replace(/"/g, '""');
                    return `"${stringValue}"`;
                })
                .join(',')
        ),
    ];

    const csvContent = csvRows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}