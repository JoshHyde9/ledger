export type Cell = string | number | boolean | null | undefined;

// Text starting with = + - @ (or a tab/return) can run as a formula when a CSV is opened in Excel or Sheets.
// Names and bank descriptions come from other people, so they are neutralised with a leading apostrophe.
const text = (s: string) => (/^[=+\-@\t\r]/.test(s) ? "'" + s : s);

export function cell(v: Cell): string {
  if (v === null || v === undefined) return '';
  if (typeof v === 'number') return Number.isFinite(v) ? String(Math.round(v * 100) / 100) : '';
  if (typeof v === 'boolean') return v ? 'Yes' : 'No';
  const s = text(v);
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

// UTF-8 with a byte-order mark so Excel shows accents and symbols correctly
export const csv = (rows: Cell[][]) => '\uFEFF' + rows.map(r => r.map(cell).join(',')).join('\r\n') + '\r\n';
