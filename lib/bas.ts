import type { Tx } from "./types";

import { gst } from "./money";

export interface BASResult {
	period: {
		start: string;
		end: string;
	};
	sales: number;
	gstCollected: number;
	gstPaid: number;
	paygInstalments: number;
	amountPayable: number;
	amountRefundable: number;
	netAmount: number;
	transactions: {
		sales: number;
		purchases: number;
	};
}

const inPeriod = (date: string | undefined, start: string, end: string) => {
	return !!date && date >= start && date <= end;
}

export const calculateBAS = ({
	sales,
	purchases,
	start,
	end,
	paygInstalments = 0,
}: {
	sales: Tx[];
	purchases: Tx[];
	start: string;
	end: string;
	paygInstalments?: number;
}): BASResult => {
	const periodSales = sales.filter((tx) => inPeriod(tx.date, start, end));

	const periodPurchases = purchases.filter((tx) => inPeriod(tx.date, start, end));

	const totalSales = periodSales.reduce((total, tx) => total + tx.amt, 0);

	const gstCollected = periodSales.reduce((total, tx) => total + gst(tx), 0);

	const gstPaid = periodPurchases.reduce((total, tx) => total + gst(tx), 0);

	const amountPayable = gstCollected + paygInstalments;
	const amountRefundable = gstPaid;

	const netAmount = amountPayable - amountRefundable;

	return {
		period: { start, end },
		sales: totalSales,
		gstCollected,
		gstPaid,
		paygInstalments,
		amountPayable,
		amountRefundable,
		netAmount,
		transactions: {
			sales: periodSales.length,
			purchases: periodPurchases.length,
		},
	};
};
