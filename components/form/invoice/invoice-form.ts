import type { Line, Tx } from "@/lib/types";

import { addDays, lineGst, lineNet, net, sum, today } from "@/lib/ledger";

export type InvoiceKind = "tax" | "std"; // tax = tax invoice (charges GST), std = standard invoice (no GST)

export interface LineItemDraft {
	description: string;
	quantity: string;
	unitPrice: string;
	hasGst: boolean;
}

export interface InvoiceDraft {
	businessName: string;
	customerName: string;
	abn: string;
	email: string;
	address: string;
	issueDate: string;
	dueDate: string;
	lineItems: LineItemDraft[];
}

export const emptyLineItem = (): LineItemDraft => ({ description: "", quantity: "1", unitPrice: "", hasGst: true });

export const emptyDraft = (): InvoiceDraft => ({
	businessName: "",
	customerName: "",
	abn: "",
	email: "",
	address: "",
	issueDate: today(),
	dueDate: addDays(14),
	lineItems: [emptyLineItem()],
});

export const draftFromInvoice = (invoice: Tx): InvoiceDraft => {
	// Older invoices have no line items, so show their total as a single line
	const lines: Line[] = invoice.lines ?? [
		{ desc: invoice.desc || "Services", qty: 1, price: Math.round(net(invoice) * 100) / 100, gst: invoice.gst },
	];
	const customer = invoice.customer ?? {};
	return {
		businessName: customer.business || "",
		customerName: invoice.party,
		abn: customer.abn || "",
		email: customer.email || "",
		address: customer.address || "",
		issueDate: invoice.date,
		dueDate: invoice.due,
		lineItems: lines.map((line) => ({
			description: line.desc,
			quantity: String(line.qty),
			unitPrice: String(line.price),
			hasGst: invoice.gst ? line.gst : true,
		})),
	};
};

export const draftFromCopy = (invoice: Tx): InvoiceDraft => ({
  ...draftFromInvoice(invoice),
  issueDate: today(),
  dueDate: addDays(14),
})

export const toLine = (item: LineItemDraft, isTaxInvoice: boolean): Line => ({
	desc: item.description.trim(),
	qty: parseFloat(item.quantity) || 0,
	price: parseFloat(item.unitPrice) || 0,
	gst: isTaxInvoice && item.hasGst,
});

// The amount shown against a single row while it is being typed
export const lineAmount = ({ quantity, unitPrice }: LineItemDraft) =>
	Number(quantity) > 0 && Number(unitPrice) >= 0 ? Number(quantity) * Number(unitPrice) : 0;

// A row the user has typed into (a quantity of 1 is the default, so it doesn't count on its own)
const isStarted = ({ description, quantity, unitPrice }: LineItemDraft) =>
	Boolean(description.trim() || unitPrice || (quantity && quantity !== "1"));

// Free items are allowed, but the $0 has to be typed in so a forgotten price isn't saved as free
const isComplete = ({ description, quantity, unitPrice }: LineItemDraft) =>
	Boolean(description.trim()) && Number(quantity) > 0 && unitPrice !== "" && Number(unitPrice) >= 0;

// Lines that are complete enough to be saved
export const completeLines = (items: LineItemDraft[], isTaxInvoice: boolean) =>
	items.filter(isComplete).map((item) => toLine(item, isTaxInvoice));

export function validateInvoice(draft: InvoiceDraft, lines: Line[], isTaxInvoice: boolean): string | null {
	const hasUnfinishedRow = draft.lineItems.some((item) => isStarted(item) && !isComplete(item));

	if (hasUnfinishedRow) {
		return "Finish or remove incomplete lines. Each needs a description, quantity and price (enter 0 for free items).";
	}

	if (!(draft.customerName.trim() || draft.businessName.trim()) || !lines.length) {
		return "Add a customer or business name and at least one line with a description, quantity and price.";
	}

	if (isTaxInvoice && !lines.some((line) => lineGst(line) > 0)) {
		return "A tax invoice needs GST on at least one line. For a sale with no GST, switch to Invoice.";
	}

	return null;
}

export function buildInvoice(draft: InvoiceDraft, lines: Line[]) {
	const subtotal = sum(lines, lineNet);
	const gstTotal = sum(lines, lineGst);
	return {
		type: "inv" as const,
		party: draft.customerName.trim() || draft.businessName.trim(),
		desc: lines[0].desc + (lines.length > 1 ? ` +${lines.length - 1} more` : ""),
		date: draft.issueDate.replace(/\s/g, ""),
		due: draft.dueDate.replace(/\s/g, ""),
		amt: Math.round((subtotal + gstTotal) * 100) / 100,
		gst: gstTotal > 0,
		lines,
		customer: {
			business: draft.businessName.trim(),
			abn: draft.abn.trim(),
			address: draft.address.trim(),
			email: draft.email.trim(),
		},
	};
}
