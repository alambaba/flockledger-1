const ARABIC_INDIC = '٠١٢٣٤٥٦٧٨٩';
const EASTERN_PERSIAN = '۰۱۲۳۴۵۶۷۸۹';

/**
 * Cleans text typed into a numeric field.
 *
 * Android keyboards for Sindhi / Urdu / Arabic often type Eastern digits
 * (۱۲۳ / ١٢٣). A native `type="number"` input rejects those and a controlled
 * React input then refuses further edits. This converts them to ASCII digits,
 * keeps at most one decimal point and drops everything else.
 */
export function sanitizeDecimalInput(raw: string): string {
  let out = '';
  for (const ch of raw) {
    const a = ARABIC_INDIC.indexOf(ch);
    const p = EASTERN_PERSIAN.indexOf(ch);
    if (a >= 0) out += String(a);
    else if (p >= 0) out += String(p);
    else if (ch === '٫' || ch === '،' || ch === ',') continue;
    else if ((ch >= '0' && ch <= '9') || ch === '.') out += ch;
  }
  const firstDot = out.indexOf('.');
  if (firstDot === -1) return out;
  return out.slice(0, firstDot + 1) + out.slice(firstDot + 1).replace(/\./g, '');
}
