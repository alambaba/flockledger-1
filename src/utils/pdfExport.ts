import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

const PAGE_W_MM = 210;
const PAGE_H_MM = 297;
const MARGIN_MM = 10;
const RENDER_SCALE = 2;

/**
 * Renders a DOM element to a multi-page A4 PDF.
 *
 * The element is rasterised by the browser (html2canvas), so Sindhi / Urdu
 * text is shaped correctly using the app's own web fonts. Any descendant with
 * the `data-pdf-row` attribute is treated as an unbreakable row: page breaks
 * are moved to the nearest row boundary so lines are never cut in half.
 *
 * On Android (Capacitor) the PDF is written to the cache folder and the native
 * share sheet opens (save to Files, WhatsApp, print, ...). In a normal browser
 * the PDF is downloaded.
 */
export async function exportElementAsPdf(
  element: HTMLElement,
  fileName: string,
  shareTitle?: string,
): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const rootTop = element.getBoundingClientRect().top;
  const rowBottoms = Array.from(element.querySelectorAll<HTMLElement>('[data-pdf-row]'))
    .map((row) => (row.getBoundingClientRect().bottom - rootTop) * RENDER_SCALE)
    .sort((a, b) => a - b);

  const canvas = await html2canvas(element, {
    scale: RENDER_SCALE,
    backgroundColor: '#ffffff',
    useCORS: true,
    logging: false,
    onclone: (_doc, cloned) => {
      cloned.style.position = 'static';
      cloned.style.left = '0';
      cloned.style.top = '0';
      cloned.style.overflow = 'visible';
      cloned.style.maxHeight = 'none';
      cloned.style.height = 'auto';
    },
  });

  const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
  const contentW = PAGE_W_MM - MARGIN_MM * 2;
  const contentH = PAGE_H_MM - MARGIN_MM * 2;
  const mmPerPx = contentW / canvas.width;
  const pageHeightPx = Math.floor(contentH / mmPerPx);

  let y = 0;
  let pageIndex = 0;
  while (y < canvas.height) {
    let end = Math.min(y + pageHeightPx, canvas.height);
    if (end < canvas.height) {
      // Move the cut up to the last row boundary that still fits on this page.
      let best = -1;
      for (const b of rowBottoms) {
        if (b > y + pageHeightPx) break;
        if (b > y) best = b;
      }
      if (best > y + pageHeightPx * 0.4) end = Math.floor(best);
    }

    const sliceH = end - y;
    const slice = document.createElement('canvas');
    slice.width = canvas.width;
    slice.height = sliceH;
    const ctx = slice.getContext('2d');
    if (!ctx) throw new Error('Canvas is not available');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, slice.width, slice.height);
    ctx.drawImage(canvas, 0, y, canvas.width, sliceH, 0, 0, canvas.width, sliceH);

    if (pageIndex > 0) pdf.addPage();
    pdf.addImage(
      slice.toDataURL('image/jpeg', 0.92),
      'JPEG',
      MARGIN_MM,
      MARGIN_MM,
      contentW,
      sliceH * mmPerPx,
      undefined,
      'FAST',
    );

    y = end;
    pageIndex += 1;
  }

  const safeName = fileName.replace(/[^a-zA-Z0-9._-]+/g, '_');

  if (Capacitor.isNativePlatform()) {
    const dataUri = pdf.output('datauristring');
    const base64 = dataUri.slice(dataUri.indexOf('base64,') + 'base64,'.length);
    const written = await Filesystem.writeFile({
      path: safeName,
      data: base64,
      directory: Directory.Cache,
    });
    await Share.share({
      title: shareTitle ?? safeName,
      url: written.uri,
      dialogTitle: shareTitle ?? safeName,
    });
    return;
  }

  pdf.save(safeName);
}
