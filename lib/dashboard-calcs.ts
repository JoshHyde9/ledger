import type { BankLine, Tx } from "@/lib/types";

import { net, pad, periods, status, sum } from "@/lib/ledger";
import { asideTotal } from "@/lib/tax";

export const getDashboardData = (transactions: Tx[], bankLines: BankLine[], gstRegistered: boolean) => {
	const invoices = transactions.filter((t) => t.type === "inv");
	const bills = transactions.filter((t) => t.type === "bill");

	const outstandingInvoices = invoices.filter((t) => !t.paid);
	const outstandingBills = bills.filter((t) => !t.paid);
	const overdueInvoices = outstandingInvoices.filter((t) => status(t) === "Overdue");

	const { fy } = periods();

	const amount = gstRegistered ? net : (t: Tx) => t.amt;

	const incomeThisFY = sum(invoices.filter((t) => t.date >= fy[1]), amount);
	const expensesThisFY = sum(bills.filter((t) => t.date >= fy[1]), amount);

	const bankLinesToReconcile = bankLines.filter((b) => b.st === "open").length;

	const taxTransferTotal = bankLines
		.filter((b) => b.aside && !b.transferredOn)
		.reduce((total, b) => total + (b.aside ? asideTotal(b.aside) : 0), 0);

	const now = new Date();

	const monthlyActivity = Array.from({ length: 6 }, (_, i) => {
		const date = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
		const month = `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
		return {
			month,
			label: date.toLocaleString("en-AU", { month: "short" }),
			income: sum(
				invoices.filter((t) => t.date.startsWith(month)),
				amount
			),
			expenses: sum(
				bills.filter((t) => t.date.startsWith(month)),
				amount,
			),
		};
	});

	const maxMonthlyAmount = Math.max(1, ...monthlyActivity.flatMap(({ income, expenses }) => [income, expenses]));

	const recentTransactions = [...transactions].sort((a, b) => b.id - a.id).slice(0, 6);

	return {
		outstandingInvoiceTotal: sum(outstandingInvoices, (t) => t.amt),
		overdueInvoiceCount: overdueInvoices.length,
		taxTransferTotal,
		bankLinesToReconcile,
		outstandingBillTotal: sum(outstandingBills, (t) => t.amt),
		outstandingBillCount: outstandingBills.length,
		incomeThisFY,
		expensesThisFY,
		profitThisFY: incomeThisFY - expensesThisFY,
		monthlyActivity,
		maxMonthlyAmount,
		recentTransactions,
	};
};
