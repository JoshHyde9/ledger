import type { BankLine } from './types';

const pad = (n: number) => String(n).padStart(2, '0');

export function csvRows(s: string): string[][] {
  const r: string[][] = []; let row: string[] = [], c = '', q = false;
  const push = () => { row.push(c); c = ''; if (row.some(x => x.trim())) r.push(row); row = []; };
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (q) { if (ch === '"' && s[i + 1] === '"') { c += '"'; i++; } else if (ch === '"') q = false; else c += ch; }
    else if (ch === '"') q = true;
    else if (ch === ',') { row.push(c); c = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && s[i + 1] === '\n') i++; push(); }
    else c += ch;
  }
  push();
  return r;
}

// day/month/year, ISO, or anything Date can parse
export const pd = (raw: unknown): string | null => {
  const s = String(raw || '').trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return m[0];
  m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/);
  if (m) { let y = +m[3]; if (y < 100) y += 2000; return y + '-' + pad(+m[2]) + '-' + pad(+m[1]); }
  const d = new Date(s + ' 12:00');
  return s && !Number.isNaN(d.getTime()) ? d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) : null;
};

export const nm = (raw: unknown): number => {
  const s = String(raw || '').trim(); if (!s) return 0;
  const neg = /^\(.*\)$/.test(s) || s.includes('-') || /\bDR\b/i.test(s);
  const v = parseFloat(s.replace(/[^0-9.]/g, ''));
  return Number.isNaN(v) ? 0 : (neg ? -v : v);
};

export function parseBank(txt: string, existing: BankLine[]): { error?: string; lines: BankLine[]; dup: number } {
  const R = csvRows(txt);
  if (!R.length) return { error: 'That file looks empty.', lines: [], dup: 0 };
  const hasH = !pd(R[0][0]), h = R[0].map(x => x.toLowerCase()), body = hasH ? R.slice(1) : R;
  let ci = { d: 0, a: 1, s: 2, db: -1, cr: -1 }; // headerless: Date, Amount, Description
  if (hasH) {
    const f = (...k: string[]) => h.findIndex(x => k.some(y => x.includes(y)));
    ci = { d: f('date'), s: f('descr', 'narr', 'detail', 'memo', 'payee', 'particular', 'reference'), a: f('amount'), db: f('debit', 'withdraw', 'paid out'), cr: f('credit', 'deposit', 'paid in') };
  }
  if (ci.d < 0 || ci.s < 0 || (ci.a < 0 && ci.db < 0 && ci.cr < 0))
    return { error: 'Couldn’t find date, description and amount columns. Check the file has a header row like Date, Description, Amount.', lines: [], dup: 0 };
  const lines: BankLine[] = []; let dup = 0; const base = Date.now();
  body.forEach(r => {
    const date = pd(r[ci.d]); if (!date) return;
    const amt = (ci.db >= 0 || ci.cr >= 0)
      ? (ci.cr >= 0 ? Math.abs(nm(r[ci.cr])) : 0) - (ci.db >= 0 ? Math.abs(nm(r[ci.db])) : 0)
      : nm(r[ci.a]);
    const desc = (r[ci.s] || '').trim(); if (!amt) return;
    if ([...existing, ...lines].some(b => b.date === date && b.amt === amt && b.desc === desc)) { dup++; return; }
    lines.push({ id: base + lines.length, date, desc, amt, st: 'open' });
  });
  return { lines, dup };
}
