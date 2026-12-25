"use server";
import * as q from "@/db/queries";
import { calculateBAS } from "@/lib/bas";
import { ATO_GROUPS } from "@/lib/categories";
import { renderInvoicePdf } from "@/lib/invoice-pdf";
import { sendMail } from "@/lib/mail";
import { cleanName, MAX_BYTES, sniffMime } from "@/lib/receipts";
import type { Aside, BankLine, LegacyData, SendInput, SendResult, Settings, State } from "@/lib/types";

// Every mutation returns the fresh ledger so the UI always reflects what is in the database.
type NewTx = Parameters<typeof q.insertTx>[0];
const ledger = (): Promise<State> => q.getLedger();

export async function loadAll(): Promise<{ S: State; settings: Settings }> {
	const [S, settings] = await Promise.all([q.getLedger(), q.getSettings()]);
	return { S, settings };
}
export async function addTx(f: NewTx) {
	await q.insertTx(f);
	return ledger();
}
export async function updateTx(id: number, f: NewTx) {
	await q.updateTx(id, f);
	return ledger();
}
export async function pay(id: number, on: string) {
	await q.payTx(id, on);
	return ledger();
}
export async function del(id: number) {
	await q.removeTx(id);
	return ledger();
}
export async function addBank(lines: BankLine[]) {
	await q.insertBank(lines);
	return ledger();
}
export async function reconcile(bankId: number, txId: number, aside?: Aside) {
	await q.reconcileLine(bankId, txId, aside);
	return ledger();
}
export async function create(bankId: number, party: string, gst: boolean, aside?: Aside) {
	await q.createFromLine(bankId, party, gst, aside);
	return ledger();
}
export async function ignore(bankId: number) {
	await q.ignoreLine(bankId);
	return ledger();
}
export async function undo(bankId: number) {
	await q.undoLine(bankId);
	return ledger();
}
export async function transfer(bankId: number, on: string | null) {
	await q.markTransferred(bankId, on);
	return ledger();
}
export async function transferAll(on: string) {
	await q.markAllTransferred(on);
	return ledger();
}
export async function sample(base: string) {
	await q.seedSample(base);
	return ledger();
}
export async function sampleBank(base: string) {
	await q.seedSampleBank(base);
	return ledger();
}
export async function saveSettings(s: Settings) {
	await q.saveSettings(s);
}
export async function importLegacy(d: LegacyData) {
	await q.importLegacy(d);
	return loadAll();
}

const ATO = new Set<string>(ATO_GROUPS);

export const setCategory = async (txId: number, categoryId: number | null) => {
	await q.setTxCategory(txId, categoryId);
	return ledger();
};

export async function addCategory(name: string, ato: string) {
	const n = name.trim().slice(0, 60);
	if (!n || !ATO.has(ato)) throw new Error("Enter a name and choose a tax return item.");
	await q.addCategory(n, ato);
	return ledger();
}

export async function updateCategory(id: number, p: { name?: string; ato?: string; archived?: boolean }) {
	const name = p.name?.trim().slice(0, 60);
	if (p.name !== undefined && !name) throw new Error("A category needs a name.");
	if (p.ato !== undefined && !ATO.has(p.ato)) throw new Error("Unknown tax return item.");
	await q.updateCategory(id, { name, ato: p.ato, archived: p.archived });
	return ledger();
}

// Receipts: checked by the real file contents (not the name) and capped at 10 MB
async function readReceipt(form?: FormData) {
	const file = form?.get("file");
	if (!(file instanceof File)) return null;
	if (file.size === 0 || file.size > MAX_BYTES) throw new Error("A receipt must be between 1 byte and 10 MB");
	const bytes = new Uint8Array(await file.arrayBuffer());
	const mime = sniffMime(bytes);
	if (!mime) throw new Error("A receipt must be a PDF, JPG, PNG, WEBP or HEIC file");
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
	if (!r) throw new Error("No file received");
	await q.addReceipt(txId, r.name, r.mime, r.data);
	return ledger();
}
export async function deleteReceipt(id: number) {
	await q.removeReceipt(id);
	return ledger();
}

export async function deleteBankLine(id: number) {
	await q.removeBankLine(id);
	return ledger();
}
export async function clearBankLines(status: "open" | "ign") {
	if (status !== "open" && status !== "ign") throw new Error("Only unreconciled lines can be cleared");
	await q.removeBankLines(status);
	return ledger();
}

const EMAIL = /^[^\s@,;<>" ]+@[^\s@,;<>" ]+\.[^\s@,;<>" ]+$/;

export async function sendInvoice(txId: number, input: SendInput): Promise<{ S: State; result: SendResult }> {
	// Return the latest Ledger state alongside an error.
	const fail = async (error: string) => ({
		S: await ledger(),
		result: { ok: false, error },
	});

	// 1. Validate the recipient.
	const to = input.to.trim();

	if (!EMAIL.test(to)) {
		return fail("Enter one valid email address.");
	}

	// 2. Retrieve the transaction.
	const t = await q.getTx(txId);

	if (t?.type !== "inv") {
		return fail("That invoice no longer exists.");
	}

	// 3. Retrieve business settings.
	const s = await q.getSettings();

	// Remove line breaks from the subject to prevent header injection.
	const subject =
		input.subject
			.replace(/[\r\n]+/g, " ")
			.trim()
			.slice(0, 200) || `Invoice ${t.ref}`;

	let ok = true;
	let error: string | undefined;
	let messageId: string | undefined;

	try {
		// 4. Generate the invoice PDF.
		const pdf = await renderInvoicePdf(t, s);

		// 5. Send the email.
		const info = await sendMail({
			to,
			subject,
			text: input.message.slice(0, 5000),
			fromName: s.name,

			// Send a copy to the business email if requested.
			bcc: input.copyMe && EMAIL.test(s.email) ? s.email : undefined,

			// Allow customers to reply to the business email.
			replyTo: EMAIL.test(s.email) ? s.email : undefined,

			// Attach the generated invoice PDF.
			attachments: [
				{
					fileName: `${t.ref}.pdf`,
					content: pdf,
					contentType: "application/pdf",
				},
			],
		});

		messageId = info.messageId;
	} catch (e) {
		// Capture email/PDF generation failures.
		ok = false;

		error = (e instanceof Error ? e.message : String(e)).slice(0, 300);
	}

	// 6. Record the email attempt, whether successful or not.
	await q.addInvoiceEmail({
		txId,
		to,
		subject,
		ok,
		error,
		messageId,
	});

	// 7. Return the updated Ledger state and result.
	return {
		S: await ledger(),
		result: {
			ok,
			error,
		},
	};
}

export const getBASReport = async (input: { start: string; end: string; paygInstalments?: number }) => {
	const settings = await q.getSettings();

	if (!settings.gstRegistered) {
		throw new Error("BAS is only available to GST-registered businesses.");
	}

	if (!/^\d{4}-\d{2}-\d{2}$/.test(input.start) || !/^\d{4}-\d{2}-\d{2}$/.test(input.end) || input.start > input.end) {
		throw new Error("Invalid BAS reporting period.");
	}

	const payg = input.paygInstalments ?? 0;

	if (!Number.isFinite(payg) || payg < 0) {
		throw new Error("Invalid PAYG instalment amount.");
	}

	const transactions = await q.getTransactionsForBAS();

	return calculateBAS({
		sales: transactions.filter((t) => t.type === "inv"),
		purchases: transactions.filter((t) => t.type === "bill"),
		start: input.start,
		end: input.end,
		paygInstalments: payg,
	});
}
