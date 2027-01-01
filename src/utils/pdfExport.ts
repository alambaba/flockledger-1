import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

const PAGE_W_MM = 210;
const PAGE_H_MM = 297;
const MARGIN_MM = 10;
const RENDER_SCALE = 3;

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
    .map((row) => row.getBoundingClientRect().bottom - rootTop)
    .sort((a, b) => a - b);

  const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
  const contentW = PAGE_W_MM - MARGIN_MM * 2;
  const contentH = PAGE_H_MM - MARGIN_MM * 2;
  const { width, height } = element.getBoundingClientRect();
  const mmPerPx = contentW / width;
  const pageHeight = Math.floor(contentH / mmPerPx);

  // Each page is rendered on its own: one canvas for a long report can exceed
  // the device's canvas limit and come out blank or unreadable.
  // html2canvas measures the text baseline with an <img> in the live page, and
  // Tailwind's `img { display: block }` makes it draw text too low in each cell.
  const baselineFix = document.createElement('style');
  baselineFix.textContent = 'body > div > img { display: inline-block !important; }';
  document.head.appendChild(baselineFix);

  let y = 0;
  let pageIndex = 0;
  while (y < height) {
    let end = Math.min(y + pageHeight, height);
    if (end < height) {
      // Move the cut up to the last row boundary that still fits on this page.
      let best = -1;
      for (const b of rowBottoms) {
        if (b > y + pageHeight) break;
        if (b > y) best = b;
      }
      if (best > y + pageHeight * 0.4) end = Math.ceil(best);
    }

    const canvas = await html2canvas(element, {
      scale: RENDER_SCALE,
      y,
      height: end - y,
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
        cloned.style.letterSpacing = 'normal';
      },
    });

    if (pageIndex > 0) pdf.addPage();
    // PNG keeps text edges sharp; JPEG smears them.
    pdf.addImage(
      canvas.toDataURL('image/png'),
      'PNG',
      MARGIN_MM,
      MARGIN_MM,
      contentW,
      (end - y) * mmPerPx,
      undefined,
      'FAST',
    );

    y = end;
    pageIndex += 1;
  }
  baselineFix.remove();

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
