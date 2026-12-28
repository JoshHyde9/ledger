import type { Tx } from "@/lib/types";
import type { InvoiceDraft } from "./invoice-form";

export type CustomerLookupField = "customerName" | "businessName";

const unique = (values: string[]) => [...new Set(values)];

export const customerNames = (transactions: Tx[]) =>
	unique(transactions.filter((tx) => tx.type === "inv").map((tx) => tx.party));

export const businessNames = (transactions: Tx[]) =>
	unique(
		transactions.filter((tx) => tx.type === "inv" && tx.customer?.business).map((tx) => tx.customer?.business || ""),
	);

// Picking a known customer or business fills in the rest of their details (only while those are still empty)
export const autofillCustomer = (
	draft: InvoiceDraft,
	field: CustomerLookupField,
	value: string,
	transactions: Tx[],
): InvoiceDraft => {
	const next = { ...draft, [field]: value };
	const match = transactions.find(
		(tx) =>
			tx.type === "inv" &&
			tx.customer &&
			(field === "customerName" ? tx.party === value : tx.customer.business === value),
	);
	if (!match || draft.abn || draft.email || draft.address) return next;

	const customer = match.customer ?? {};
	return {
		...next,
		customerName: field === "customerName" ? value : draft.customerName || match.party,
		businessName: field === "businessName" ? value : draft.businessName || customer.business || "",
		abn: customer.abn || "",
		email: customer.email || "",
		address: customer.address || "",
	};
};
