/** Safari still reads the file after the click returns: the link lives this long. */
export const CSV_URL_REVOKE_MS = 60_000;

/** A byte-order mark first, so Excel reads the Vietnamese text as UTF-8. */
const BOM = '\uFEFF';

/** Saves a CSV text as a file through the browser's download. */
export function downloadCsv(fileName: string, csv: string): void {
  const url = URL.createObjectURL(new Blob([BOM, csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), CSV_URL_REVOKE_MS);
}
