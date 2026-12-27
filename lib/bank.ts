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

export const parseBank = (txt: string, existingLines: BankLine[]): { error?: string; lines: BankLine[]; dup: number } => {
  const rows = csvRows(txt);

  if (!rows.length) return { error: 'That file looks empty.', lines: [], dup: 0 };

  const hasHeader = !pd(rows[0][0]);
  const headers = rows[0].map(cell => cell.toLowerCase());
  const dataRows = hasHeader ? rows.slice(1) : rows;

  // Headerless layout: Date, Amount, Description. -1 means the file has no such column
  let columns = { date: 0, amount: 1, description: 2, debit: -1, credit: -1 };

  if (hasHeader) {
    const findColumn = (...keywords: string[]) => headers.findIndex(header => keywords.some(keyword => header.includes(keyword)));

    columns = {
      date: findColumn("date"),
      description: findColumn("descr", "narr", "detail", "memo", "payee", "particular", "reference"),
      amount: findColumn("amount"),
      debit: findColumn("debit", "withdraw", "paid out"),
      credit: findColumn("credit", "deposit", "paid in"),
    };
  }

  const hasDebitOrCredit = columns.debit >= 0 || columns.credit >= 0;
  if (columns.date < 0 || columns.description < 0 || (columns.amount < 0 && !hasDebitOrCredit))
    return { error: "Couldn’t find date, description and amount columns. Check the file has a header row like Date, Description, Amount.", lines: [], dup: 0 };

  const lineKey = (date: string, amount: number, description: string) => JSON.stringify([date, amount, description]);
  const unmatchedCounts = new Map<string, number>();

  for (const line of existingLines) {
    const key = lineKey(line.date, line.amt, line.desc);
    unmatchedCounts.set(key, (unmatchedCounts.get(key) ?? 0) + 1);
  }

  const newLines: BankLine[] = [];
  let duplicateCount = 0;
  const baseId = Date.now();

  for (const row of dataRows) {
    const date = pd(row[columns.date]);
    if (!date) continue;

    const credit = columns.credit >= 0 ? Math.abs(nm(row[columns.credit])) : 0;
    const debit = columns.debit >= 0 ? Math.abs(nm(row[columns.debit])) : 0;
    const amount = hasDebitOrCredit ? credit - debit : nm(row[columns.amount]);
    if (!amount) continue;

    const description = (row[columns.description] || "").trim();

    // Each line already in Ledger accounts for one matching row, so identical transactions within a file are all kept
    const key = lineKey(date, amount, description);
    const unmatched = unmatchedCounts.get(key) ?? 0;
    if (unmatched > 0) {
      unmatchedCounts.set(key, unmatched - 1);
      duplicateCount++;
      continue;
    }

    newLines.push({ id: baseId + newLines.length, date, desc: description, amt: amount, st: "open" });
  }

  return { lines: newLines, dup: duplicateCount };
}
