import type { Category, Tx } from "./types";

import { gst, net } from "./money";

export const ATO_GROUPS = [
	"Cost of sales",
	"Contractor, sub-contractor and commission expenses",
	"Superannuation expenses",
	"Bad debts",
	"Lease expenses",
	"Rent expenses",
	"Interest expenses",
	"Depreciation expenses",
	"Motor vehicle expenses",
	"Repairs and maintenance",
	"All other expenses",
] as const;
export type AtoGroup = (typeof ATO_GROUPS)[number];

// Starting list, created once. Accounting fees, advertising and office supplies all belong under "All other expenses".
export const DEFAULT_CATEGORIES: { name: string; ato: AtoGroup }[] = [
	{ name: "Materials and stock", ato: "Cost of sales" },
	{ name: "Subcontractors", ato: "Contractor, sub-contractor and commission expenses" },
	{ name: "Rent (premises)", ato: "Rent expenses" },
	{ name: "Equipment leases", ato: "Lease expenses" },
	{ name: "Loan interest", ato: "Interest expenses" },
	{ name: "Equipment and tools", ato: "Depreciation expenses" },
	{ name: "Vehicle (fuel, rego, tolls)", ato: "Motor vehicle expenses" },
	{ name: "Repairs and maintenance", ato: "Repairs and maintenance" },
	{ name: "Software and subscriptions", ato: "All other expenses" },
	{ name: "Phone and internet", ato: "All other expenses" },
	{ name: "Office supplies", ato: "All other expenses" },
	{ name: "Insurance", ato: "All other expenses" },
	{ name: "Advertising and marketing", ato: "All other expenses" },
	{ name: "Accounting and legal", ato: "All other expenses" },
	{ name: "Travel and accommodation", ato: "All other expenses" },
	{ name: "Training and education", ato: "All other expenses" },
	{ name: "Bank fees", ato: "All other expenses" },
	{ name: "Home office", ato: "All other expenses" },
	{ name: "Other", ato: "All other expenses" },
];

export interface CategoryRow {
	id: number | null;
	name: string;
	ato: string;
	count: number;
	gst: number;
	amount: number;
}

export interface AtoRow {
	ato: string;
	count: number;
	amount: number;
}

// If registered for GST, claim the GST back on  BAS, so the deduction is the amount without GST.
// If not registered, GST cannot be claimed back, so the deduction is the full amount paid.
export const claimAmount = (t: Tx, gstRegistered: boolean) => (gstRegistered ? net(t) : t.amt);

// The category used last time an item was bought from this supplier
export const suggestCategory = (tx: Tx[], cats: Category[], supplier: string): number | undefined => {
	const s = supplier.trim().toLowerCase();
	if (!s) return undefined;
	const prev = [...tx].reverse().find((t) => t.type === "bill" && t.categoryId && t.party.trim().toLowerCase() === s);
	return prev && cats.some((c) => c.id === prev.categoryId && !c.archived) ? prev.categoryId : undefined;
};

export const categorySummary = (purchases: Tx[], cats: Category[], gstRegistered: boolean) => {
	const rows = new Map<number | null, CategoryRow>();

	for (const t of purchases) {
		const key = cats.some((c) => c.id === t.categoryId) ? (t.categoryId ?? null) : null,
			c = cats.find((x) => x.id === key);
		const r = rows.get(key) ?? {
			id: key,
			name: c?.name ?? "Uncategorised",
			ato: c?.ato ?? "",
			count: 0,
			gst: 0,
			amount: 0,
		};
		r.count++;
		r.gst += t.gst ? gst(t) : 0;
		r.amount += claimAmount(t, gstRegistered);
		rows.set(key, r);
	}

	const r2 = (n: number) => Math.round(n * 100) / 100; // work in whole cents so the columns add up exactly

	for (const r of rows.values()) {
		r.gst = r2(r.gst);
		r.amount = r2(r.amount);
	}

	const byCategory = [...rows.values()].sort(
		(a, b) => (a.id === null ? 1 : 0) - (b.id === null ? 1 : 0) || b.amount - a.amount,
	);
	const ato = new Map<string, AtoRow>();

	for (const r of byCategory.filter((x) => x.id !== null)) {
		const a = ato.get(r.ato) ?? { ato: r.ato, count: 0, amount: 0 };
		a.count += r.count;
		a.amount = r2(a.amount + r.amount);
		ato.set(r.ato, a);
	}

	const order = (g: string) => ATO_GROUPS.indexOf(g as AtoGroup);

	return {
		byCategory,
		byAto: [...ato.values()].sort((a, b) => order(a.ato) - order(b.ato)),
		uncategorised: rows.get(null) ?? null,
		total: r2(byCategory.reduce((s, r) => s + r.amount, 0)),
		gst: r2(byCategory.reduce((s, r) => s + r.gst, 0)),
	};
};
