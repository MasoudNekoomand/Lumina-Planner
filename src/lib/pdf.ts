import type { Lang } from '../types';

export const PDF_WIDTH = 1123;
export const PDF_HEIGHT = 794;
const PDF_SCALE = 3;

function localDateStamp(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * Rasterises the dedicated print layout at 3× (≈288 DPI on A4) and wraps it in an A4 landscape PDF.
 * The PDF is generated entirely in the browser — no backend, no network requests.
 */
export async function exportPlannerPdf(lang: Lang): Promise<void> {
  const element = document.getElementById('pdf-document');
  if (!element) throw new Error('PDF layout is not mounted.');

  const family = lang === 'fa' ? '"Vazirmatn Variable"' : '"Manrope Variable"';
  const sample = lang === 'fa' ? 'برنامه هفتگی لومینا' : 'Lumina Weekly Planner';

  if ('fonts' in document) {
    await document.fonts.ready;
    await Promise.all([
      document.fonts.load(`700 24px ${family}`, sample),
      document.fonts.load(`500 12px ${family}`, sample),
      document.fonts.load(`800 24px ${family}`, sample),
    ]);
  }

  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import('html2canvas-pro'),
    import('jspdf'),
  ]);

  // Let the browser lay out the freshly loaded fonts before capturing.
  await new Promise<void>((resolve) =>
    window.requestAnimationFrame(() => window.requestAnimationFrame(() => resolve())),
  );

  const canvas = await html2canvas(element, {
    scale: PDF_SCALE,
    backgroundColor: '#f7f5fb',
    width: PDF_WIDTH,
    height: PDF_HEIGHT,
    windowWidth: PDF_WIDTH,
    windowHeight: PDF_HEIGHT,
    scrollX: 0,
    scrollY: 0,
    useCORS: true,
    logging: false,
  });

  if (!canvas.width || !canvas.height) throw new Error('PDF canvas is empty.');

  const imageData = canvas.toDataURL('image/png');
  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  pdf.setProperties({
    title: lang === 'fa' ? 'برنامه هفتگی لومینا' : 'Lumina — Weekly Planner',
    subject: lang === 'fa' ? 'برنامه هفتگی' : 'Weekly timetable',
    author: 'Lumina Weekly Planner',
    creator: 'Lumina Weekly Planner',
  });

  pdf.addImage(imageData, 'PNG', 0, 0, 297, 210, undefined, 'FAST');
  pdf.save(`lumina-weekly-planner-${localDateStamp(new Date())}.pdf`);
}
