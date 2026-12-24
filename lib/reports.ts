
import { gst, net, status, sum } from "@/lib/ledger";
import type { Tx } from "@/lib/types";

// Group transactions by customer or supplier
export function groupTransactions(transactions: Tx[]) {
	const groups: Record<string, number> = {};

	for (const transaction of transactions) {
		groups[transaction.party] =
			(groups[transaction.party] || 0) + net(transaction);
	}

	return Object.entries(groups).sort((a, b) => b[1] - a[1]);
}

// Calculate report figures
export function getReportData(transactions: Tx[], from: string) {
	const filtered = transactions.filter((t) => t.date >= from);

	const invoices = filtered.filter((t) => t.type === "inv");
	const bills = filtered.filter((t) => t.type === "bill");

	const income = sum(invoices, net);
	const expenses = sum(bills, net);

	const gstCollected = sum(invoices, gst);
	const gstPaid = sum(bills, gst);

	return {
		invoices,
		bills,
		income,
		expenses,
		profit: income - expenses,
		gstCollected,
		gstPaid,
		gstBalance: gstCollected - gstPaid,
		salesByParty: groupTransactions(invoices),
		purchasesByParty: groupTransactions(bills),
	};
}

// Export transactions to CSV
export function exportTransactionsCsv(transactions: Tx[]) {
	const headers = [
		"Ref",
		"Type",
		"Party",
		"Description",
		"Date",
		"Due",
		"Status",
		"Net",
		"GST",
		"Total",
	];

	const rows = transactions.map((t) => [
		t.ref,
		t.type === "inv" ? "Sale" : "Purchase",
		t.party,
		t.desc,
		t.date,
		t.due,
		status(t),
		net(t).toFixed(2),
		gst(t).toFixed(2),
		t.amt.toFixed(2),
	]);

	const csv = [headers, ...rows]
		.map((row) =>
			row
				.map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
				.join(","),
		)
		.join("\n");

	const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
	const url = URL.createObjectURL(blob);
	const link = document.createElement("a");

	link.href = url;
	link.download = "ledger.csv";
	link.click();

	URL.revokeObjectURL(url);
}
