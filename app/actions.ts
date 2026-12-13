'use server';
import * as q from '@/db/queries';
import { cleanName, MAX_BYTES, sniffMime } from '@/lib/receipts';
import type { Aside, BankLine, LegacyData, Settings, State } from '@/lib/types';

// Every mutation returns the fresh ledger so the UI always reflects what is in the database.
type NewTx = Parameters<typeof q.insertTx>[0];
const ledger = (): Promise<State> => q.getLedger();

export async function loadAll(): Promise<{ S: State; settings: Settings }> {
  const [S, settings] = await Promise.all([q.getLedger(), q.getSettings()]);
  return { S, settings };
}
export async function addTx(f: NewTx) { await q.insertTx(f); return ledger(); }
export async function updateTx(id: number, f: NewTx) { await q.updateTx(id, f); return ledger(); }
export async function pay(id: number, on: string) { await q.payTx(id, on); return ledger(); }
export async function del(id: number) { await q.removeTx(id); return ledger(); }
export async function addBank(lines: BankLine[]) { await q.insertBank(lines); return ledger(); }
export async function reconcile(bankId: number, txId: number, aside?: Aside) { await q.reconcileLine(bankId, txId, aside); return ledger(); }
export async function create(bankId: number, party: string, gst: boolean, aside?: Aside) { await q.createFromLine(bankId, party, gst, aside); return ledger(); }
export async function ignore(bankId: number) { await q.ignoreLine(bankId); return ledger(); }
export async function undo(bankId: number) { await q.undoLine(bankId); return ledger(); }
export async function transfer(bankId: number, on: string | null) { await q.markTransferred(bankId, on); return ledger(); }
export async function transferAll(on: string) { await q.markAllTransferred(on); return ledger(); }
export async function sample(base: string) { await q.seedSample(base); return ledger(); }
export async function sampleBank(base: string) { await q.seedSampleBank(base); return ledger(); }
export async function saveSettings(s: Settings) { await q.saveSettings(s); }
export async function importLegacy(d: LegacyData) { await q.importLegacy(d); return loadAll(); }

// Receipts: checked by the real file contents (not the name) and capped at 10 MB
async function readReceipt(form?: FormData) {
  const file = form?.get('file');
  if (!(file instanceof File)) return null;
  if (file.size === 0 || file.size > MAX_BYTES) throw new Error('A receipt must be between 1 byte and 10 MB');
  const bytes = new Uint8Array(await file.arrayBuffer());
  const mime = sniffMime(bytes);
  if (!mime) throw new Error('A receipt must be a PDF, JPG, PNG, WEBP or HEIC file');
  return { name: cleanName(file.name), mime, data: Buffer.from(bytes) };
}
export async function addPurchase(f: NewTx, form?: FormData) {
  const r = await readReceipt(form);
  const id = await q.insertTx(f);
  if (r) await q.addReceipt(id, r.name, r.mime, r.data);
  return ledger();
}
export async function uploadReceipt(txId: number, form: FormData) {
  const r = await readReceipt(form);
  if (!r) throw new Error('No file received');
  await q.addReceipt(txId, r.name, r.mime, r.data);
  return ledger();
}
export async function deleteReceipt(id: number) { await q.removeReceipt(id); return ledger(); }

export async function deleteBankLine(id: number) { await q.removeBankLine(id); return ledger(); }
export async function clearBankLines(status: 'open' | 'ign') {
  if (status !== 'open' && status !== 'ign') throw new Error('Only unreconciled lines can be cleared');
  await q.removeBankLines(status);
  return ledger();
}
