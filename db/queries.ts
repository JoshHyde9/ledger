import { and, asc, count, desc, eq, isNotNull, isNull, ne } from "drizzle-orm";
import { DEFAULT_CATEGORIES } from "@/lib/categories";
import { defaultSettings } from "../lib/defaults";
import type {
	Aside,
	BankLine,
	Category,
	InvoiceEmail,
	LegacyData,
	Receipt,
	Settings,
	State,
	Tx,
	TxType,
} from "../lib/types";
import { db } from "./index";
import { bankLines, categories, invoiceEmails, receipts, settings, transactions } from "./schema";

type Q = { select: typeof db.select };
type NewTx = Omit<Tx, "id" | "ref" | "paid" | "paidDate">;

const toTx = (r: typeof transactions.$inferSelect): Tx => ({
	id: r.id,
	type: r.type,
	ref: r.ref,
	party: r.party,
	desc: r.description,
	date: r.date,
	due: r.due ?? "",
	amt: r.amount,
	gst: r.gst,
	paid: r.paid,
	paidDate: r.paidDate ?? undefined,
	lines: r.lines ?? undefined,
	customer: r.customer ?? undefined,
	categoryId: r.categoryId ?? undefined,
});
const toBank = (r: typeof bankLines.$inferSelect): BankLine => ({
	id: r.id,
	date: r.date,
	desc: r.description,
	amt: r.amount,
	st: r.status,
	txId: r.txId ?? undefined,
	made: r.made || undefined,
	aside: r.aside ?? undefined,
	transferredOn: r.transferredOn ?? undefined,
});

const toCategory = (r: typeof categories.$inferSelect): Category => ({
	id: r.id,
	name: r.name,
	ato: r.ato,
	archived: r.archived,
});

// Create categories on fist time startup
export const seedCategories = async () => {
	const [r] = await db.select({ n: count() }).from(categories);
	if (r.n === 0) {
		await db.insert(categories).values(DEFAULT_CATEGORIES).onConflictDoNothing();
	}
};

export async function getLedger(): Promise<State> {
	const [tx, bank, rc, em, cats] = await Promise.all([
		db.select().from(transactions).orderBy(asc(transactions.id)),
		db.select().from(bankLines).orderBy(asc(bankLines.id)),
		db
			.select({
				id: receipts.id,
				txId: receipts.txId,
				name: receipts.name,
				size: receipts.size,
			})
			.from(receipts)
			.orderBy(asc(receipts.id)),
		db.select().from(invoiceEmails).orderBy(asc(invoiceEmails.id)),
		db.select().from(categories).orderBy(asc(categories.name)),
	]);

	const byTx = new Map<number, Receipt[]>();

	for (const r of rc) {
		byTx.set(r.txId, [...(byTx.get(r.txId) ?? []), { id: r.id, name: r.name, size: r.size }]);
	}

	const mailsByTx = new Map<number, InvoiceEmail[]>();

	for (const e of em) {
		mailsByTx.set(e.txId, [
			...(mailsByTx.get(e.txId) ?? []),
			{
				id: e.id,
				to: e.toAddress,
				subject: e.subject,
				ok: e.ok,
				error: e.error ?? undefined,
				sentAt: e.sentAt.toISOString(),
			},
		]);
	}

	return {
		tx: tx.map((r) => ({
			...toTx(r),
			receipts: byTx.get(r.id),
			emails: mailsByTx.get(r.id),
		})),
		bank: bank.map(toBank),
		categories: cats.map(toCategory),
	};
}

export async function getSettings(): Promise<Settings> {
	const [r] = await db.select().from(settings).where(eq(settings.id, 1));
	if (!r) return defaultSettings;
	const { id: _id, ...rest } = r;
	return rest;
}

export async function saveSettings(s: Settings, d: Pick<typeof db, "insert"> = db) {
	await d
		.insert(settings)
		.values({ id: 1, ...s })
		.onConflictDoUpdate({ target: settings.id, set: s });
}

// Next number = highest existing number + 1, so deleting an invoice never causes a duplicate reference
async function nextRef(d: Q, type: TxType) {
	const rows = await d.select({ ref: transactions.ref }).from(transactions).where(eq(transactions.type, type));
	const n = Math.max(0, ...rows.map((r) => parseInt(r.ref.split("-")[1]) || 0)) + 1;
	return (type === "inv" ? "INV-" : "BILL-") + String(n).padStart(3, "0");
}

const row = (f: NewTx, ref: string, paidOn?: string) => ({
	type: f.type,
	ref,
	party: f.party,
	description: f.desc,
	date: f.date,
	due: f.due || null,
	amount: f.amt,
	gst: f.gst,
	lines: f.lines ?? null,
	customer: f.customer ?? null,
	categoryId: f.categoryId ?? null,
	paid: !!paidOn,
	paidDate: paidOn ?? null,
});

export async function insertTx(f: NewTx) {
	const [r] = await db
		.insert(transactions)
		.values(row(f, await nextRef(db, f.type)))
		.returning({ id: transactions.id });
	return r.id;
}
// Only unpaid invoices can be changed: once paid they are matched to the bank and locked
export async function updateTx(id: number, f: NewTx) {
	await db
		.update(transactions)
		.set({
			party: f.party,
			description: f.desc,
			date: f.date,
			due: f.due || null,
			amount: f.amt,
			gst: f.gst,
			lines: f.lines ?? null,
			customer: f.customer ?? null,
		})
		.where(and(eq(transactions.id, id), eq(transactions.paid, false)));
}
export async function payTx(id: number, on: string) {
	await db.update(transactions).set({ paid: true, paidDate: on }).where(eq(transactions.id, id));
}
// Deleting something that was matched to a bank line puts that line back in "To reconcile"
// (and clears its set-aside), so it is never left marked as reconciled against nothing
export async function removeTx(id: number) {
	await db.transaction(async (t) => {
		await t
			.update(bankLines)
			.set({ status: "open", txId: null, made: false, aside: null, transferredOn: null })
			.where(eq(bankLines.txId, id));
		await t.delete(transactions).where(eq(transactions.id, id));
	});
}
export async function insertBank(lines: BankLine[]) {
	if (lines.length)
		await db.insert(bankLines).values(lines.map((l) => ({ date: l.date, description: l.desc, amount: l.amt })));
}
export async function ignoreLine(id: number) {
	await db.update(bankLines).set({ status: "ign" }).where(eq(bankLines.id, id));
}

export async function reconcileLine(bid: number, txid: number, aside?: Aside) {
	await db.transaction(async (t) => {
		const [b] = await t.select().from(bankLines).where(eq(bankLines.id, bid));
		if (!b) return;
		await t.update(transactions).set({ paid: true, paidDate: b.date }).where(eq(transactions.id, txid));
		await t
			.update(bankLines)
			.set({ status: "rec", txId: txid, made: false, aside: aside ?? null, transferredOn: null })
			.where(eq(bankLines.id, bid));
	});
}

export async function createFromLine(bid: number, party: string, g: boolean, aside?: Aside) {
	await db.transaction(async (t) => {
		const [b] = await t.select().from(bankLines).where(eq(bankLines.id, bid));
		if (!b) return;
		const type: TxType = b.amount > 0 ? "inv" : "bill";
		const f: NewTx = {
			type,
			party: party || b.description,
			desc: "From bank statement",
			date: b.date,
			due: b.date,
			amt: Math.abs(b.amount),
			gst: g,
		};

		const [n] = await t
			.insert(transactions)
			.values(row(f, await nextRef(t, type), b.date))
			.returning({ id: transactions.id });

		// Check if the new purchase's category from the same supplier is the same as the the previous purchase
		if (type === "bill") {
			const [prev] = await t
				.select({ c: transactions.categoryId })
				.from(transactions)
				.where(and(eq(transactions.party, f.party), isNotNull(transactions.categoryId)))
				.orderBy(desc(transactions.id))
				.limit(1);

			// If matches, set same category
			if (prev.c) {
				await t.update(transactions).set({ categoryId: prev.c }).where(eq(transactions.id, n.id));
			}
		}

		await t
			.update(bankLines)
			.set({ status: "rec", txId: n.id, made: true, aside: aside ?? null, transferredOn: null })
			.where(eq(bankLines.id, bid));
	});
}

export async function undoLine(bid: number) {
	await db.transaction(async (t) => {
		const [b] = await t.select().from(bankLines).where(eq(bankLines.id, bid));
		if (!b) return;
		await t
			.update(bankLines)
			.set({ status: "open", txId: null, made: false, aside: null, transferredOn: null })
			.where(eq(bankLines.id, bid));
		if (!b.txId) return;
		if (b.made) await t.delete(transactions).where(eq(transactions.id, b.txId));
		else await t.update(transactions).set({ paid: false, paidDate: null }).where(eq(transactions.id, b.txId));
	});
}

const ago = (base: string, n: number) => {
	const d = new Date(base + "T12:00:00Z");
	d.setUTCDate(d.getUTCDate() - n);
	return d.toISOString().slice(0, 10);
};

export async function seedSample(base: string) {
	const rows: [TxType, string, string, number, number][] = [
		["inv", "Harbour Cafe", "Website design", 40, 1650],
		["inv", "Delta Fitness", "Monthly retainer", 20, 880],
		["inv", "Oak & Co", "Logo package", 5, 550],
		["bill", "Adobe", "Software subscription", 30, 82.5],
		["bill", "Telstra", "Phone & internet", 10, 99],
		["bill", "Officeworks", "Stationery", 3, 44],
	];
	for (const [i, [type, party, desc, n, amt]] of rows.entries()) {
		const date = ago(base, n);
		await db
			.insert(transactions)
			.values(
				row(
					{ type, party, desc, date, due: date, amt, gst: true },
					await nextRef(db, type),
					i % 3 === 0 ? date : undefined,
				),
			);
	}
}

export async function seedSampleBank(base: string) {
	const open = await db.select().from(transactions).where(eq(transactions.paid, false)).orderBy(asc(transactions.id));
	const i = open.find((t) => t.type === "inv"),
		b = open.find((t) => t.type === "bill");
	const L: [string, number][] = [];
	if (i) L.push([i.party + " payment", i.amount]);
	if (b) L.push([b.party.toUpperCase() + " DIRECT DEBIT", -b.amount]);
	L.push(["Monthly account fee", -12.5], ["Customer deposit", 300]);
	await db.insert(bankLines).values(L.map(([description, amount]) => ({ date: base, description, amount })));
}

export async function importLegacy(d: LegacyData) {
	await db.transaction(async (t) => {
		const ids = new Map<number, number>(),
			used = new Set<string>();
		for (const x of [...d.tx].sort((a, b) => a.id - b.id)) {
			let ref = x.ref,
				k = 1;
			while (used.has(x.type + ref)) ref = x.ref + "-" + ++k; // old data could contain duplicate references
			used.add(x.type + ref);
			const [r] = await t
				.insert(transactions)
				.values(row(x, ref, x.paid ? x.paidDate || x.date : undefined))
				.returning({ id: transactions.id });
			ids.set(x.id, r.id);
		}
		for (const b of d.bank) {
			await t.insert(bankLines).values({
				date: b.date,
				description: b.desc,
				amount: b.amt,
				status: b.st,
				txId: b.txId ? (ids.get(b.txId) ?? null) : null,
				made: !!b.made,
			});
		}
		if (d.settings) await saveSettings(d.settings, t);
	});
}

export async function markTransferred(id: number, on: string | null) {
	await db.update(bankLines).set({ transferredOn: on }).where(eq(bankLines.id, id));
}
export async function markAllTransferred(on: string) {
	await db
		.update(bankLines)
		.set({ transferredOn: on })
		.where(and(isNotNull(bankLines.aside), isNull(bankLines.transferredOn)));
}

export async function addReceipt(txId: number, name: string, mime: string, data: Buffer) {
	await db.insert(receipts).values({ txId, name, mime, size: data.length, data });
}
export async function removeReceipt(id: number) {
	await db.delete(receipts).where(eq(receipts.id, id));
}
export async function getReceipt(id: number) {
	const [r] = await db.select().from(receipts).where(eq(receipts.id, id));
	return r;
}

// Unreconciled bank lines can simply be deleted (importing the statement again brings them back).
// Reconciled lines are never deleted here: use Undo first, so no invoice or purchase is left pointing at nothing.
export async function removeBankLine(id: number) {
	await db.delete(bankLines).where(and(eq(bankLines.id, id), ne(bankLines.status, "rec")));
}
export async function removeBankLines(status: "open" | "ign") {
	await db.delete(bankLines).where(eq(bankLines.status, status));
}

export async function getTx(id: number): Promise<Tx | undefined> {
	const [r] = await db.select().from(transactions).where(eq(transactions.id, id));

	return r ? toTx(r) : undefined;
}

export async function addInvoiceEmail(e: {
	txId: number;
	to: string;
	subject: string;
	ok: boolean;
	error?: string;
	messageId?: string;
}) {
	await db.insert(invoiceEmails).values({
		txId: e.txId,
		toAddress: e.to,
		subject: e.subject,
		ok: e.ok,
		error: e.error ?? null,
		messageId: e.messageId ?? null,
	});
}

export const addCategory = async (name: string, ato: string) => {
	await db.insert(categories).values({ name, ato }).onConflictDoNothing();
};

export const updateCategory = async (id: number, p: { name?: string; ato?: string; archived?: boolean }) => {
	const set = {
		...(p.name !== undefined && { name: p.name }),
		...(p.ato !== undefined && { ato: p.ato }),
		...(p.archived !== undefined && { archived: p.archived }),
	};

	if (Object.keys(set).length) {
		await db.update(categories).set(set).where(eq(categories.id, id));
	}
};

export async function setTxCategory(txId: number, categoryId: number | null) {
	await db.update(transactions).set({ categoryId }).where(eq(transactions.id, txId));
}

export const getTransactionsForBAS = async (): Promise<Tx[]> => {
  const rows = await db
    .select()
    .from(transactions)
    .orderBy(asc(transactions.id));

  return rows.map(toTx);
}
