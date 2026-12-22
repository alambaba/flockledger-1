import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { triggerDownload } from '../services/backup';
import { buildXlsxBlob, XlsxCellValue } from '../utils/xlsxExport';

const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/** Saves an .xlsx file that Google Sheets opens. On Android it opens the share sheet. */
export async function exportSheet(fileName: string, rows: XlsxCellValue[][]): Promise<void> {
  const blob = buildXlsxBlob('FlockLedger', rows);
  if (!Capacitor.isNativePlatform()) {
    triggerDownload(fileName, blob, XLSX_MIME);
    return;
  }
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
  const written = await Filesystem.writeFile({
    path: fileName,
    data: dataUrl.slice(dataUrl.indexOf(',') + 1),
    directory: Directory.Cache,
  });
  await Share.share({ title: fileName, url: written.uri, dialogTitle: fileName });
}
