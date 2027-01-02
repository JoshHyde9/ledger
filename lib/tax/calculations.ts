import type { Category, Tx } from "@/lib/types";
import type { TaxCalculationOptions, TaxCategorySummary, TaxYear, TaxYearSummary } from "./types";

/**
 * Convert dollars to integer cents.
 */
const toCents = (amount: number) => Math.round((amount + Number.EPSILON) * 100);

/**
 * Convert integer cents to dollars.
 */
const fromCents = (amount: number) => amount / 100;

/**
 * Get an Australian financial year.
 *
 * Example:
 * 2026 = 1 July 2025 to 30 June 2026.
 */
export const getTaxYear = (year: number): TaxYear => {
	const startYear = year - 1;

	return {
		year,
		start: `${startYear}-07-01`,
		end: `${year}-06-30`,
		label: `${startYear}/${String(year).slice(-2)}`,
	};
};

/**
 * Determine the financial year containing a date.
 */
export const getFinancialYear = (date: string) => {
	const [year, month] = date.split("-").map(Number);

	return month >= 7 ? year + 1 : year;
};

/**
 * Check whether a date falls within a financial year.
 */
const isInTaxYear = (date: string, year: TaxYear) => date >= year.start && date <= year.end;

/**
 * Calculate GST from a GST-inclusive amount.
 */
const gstFromInclusive = (amount: number) => Math.round(amount / 11);

/**
 * Calculate the tax-exclusive transaction amount.
 *
 * For transactions with line items:
 * - Line prices are already ex-GST.
 * - GST-registered businesses use the line totals.
 * - Unregistered businesses use the full transaction amount.
 *
 * For transactions without line items:
 * - GST is removed only when registered and applicable.
 */
const getTaxAmount = (tx: Tx, gstRegistered: boolean) => {
	if (tx.lines?.length) {
		if (!gstRegistered) {
			return toCents(tx.amt);
		}

		return tx.lines.reduce((total, line) => total + toCents(line.qty * line.price), 0);
	}

	const gross = toCents(tx.amt);

	if (!gstRegistered || !tx.gst) {
		return gross;
	}

	return gross - gstFromInclusive(gross);
};

/**
 * Calculate the GST component of a transaction.
 */
const getTransactionGst = (tx: Tx, gstRegistered: boolean) => {
	if (!gstRegistered || !tx.gst) {
		return 0;
	}

	if (tx.lines?.length) {
		return tx.lines.reduce((total, line) => {
			if (!line.gst) return total;

			const lineNet = toCents(line.qty * line.price);

			return total + Math.round(lineNet / 10);
		}, 0);
	}

	return gstFromInclusive(toCents(tx.amt));
};

/**
 * Calculate a financial-year tax summary.
 *
 * Uses accrual accounting:
 * - Sales are recognised on invoice date.
 * - Purchases are recognised on purchase date.
 * - Payment status is ignored.
 */
export const calculateTaxYear = ({
	transactions,
	categories,
	year,
	options,
}: {
	transactions: Tx[];
	categories: Category[];
	year: number;
	options: TaxCalculationOptions;
}): TaxYearSummary => {
	const financialYear = getTaxYear(year);

	const businessUse = options.businessUse ?? {};
	const nonDeductible = new Set(options.nonDeductible ?? []);

	const categoryMap = new Map(categories.map((category) => [category.id, category]));

	const yearTransactions = transactions.filter((tx) => isInTaxYear(tx.date, financialYear));

	const sales = yearTransactions.filter((tx) => tx.type === "inv");

	const purchases = yearTransactions.filter((tx) => tx.type === "bill");

	// -----------------------------------------------
	// Income
	// -----------------------------------------------

	let incomeGross = 0;
	let incomeNet = 0;
	let incomeGst = 0;

	for (const tx of sales) {
		incomeGross += toCents(tx.amt);
		incomeNet += getTaxAmount(tx, options.gstRegistered);
		incomeGst += getTransactionGst(tx, options.gstRegistered);
	}

	// -----------------------------------------------
	// Expenses
	// -----------------------------------------------

	let expenseGross = 0;
	let expenseNet = 0;
	let expenseGst = 0;
	let deductible = 0;

	let missingCategories = 0;
	let missingReceipts = 0;

	const categoryTotals = new Map<
		number | null,
		{
			category: Category | undefined;
			count: number;
			gross: number;
			deductible: number;
		}
	>();

	for (const tx of purchases) {
		const gross = toCents(tx.amt);
		const net = getTaxAmount(tx, options.gstRegistered);
		const gst = getTransactionGst(tx, options.gstRegistered);

		expenseGross += gross;
		expenseNet += net;
		expenseGst += gst;

		// Business-use adjustment.
		const percentage = Math.max(0, Math.min(100, businessUse[tx.id] ?? 100));

		const excluded = nonDeductible.has(tx.id);

		const deductibleAmount = excluded ? 0 : Math.round((net * percentage) / 100);

		deductible += deductibleAmount;

		// Category tracking.
		const category = tx.categoryId ? categoryMap.get(tx.categoryId) : undefined;

		if (!category) {
			missingCategories++;
		}

		const categoryId = category?.id ?? null;
		const existing = categoryTotals.get(categoryId);

		if (existing) {
			existing.count++;
			existing.gross += gross;
			existing.deductible += deductibleAmount;
		} else {
			categoryTotals.set(categoryId, {
				category,
				count: 1,
				gross,
				deductible: deductibleAmount,
			});
		}

		// Receipt tracking.
		if (!tx.receipts?.length) {
			missingReceipts++;
		}
	}

	// -----------------------------------------------
	// Category summaries
	// -----------------------------------------------

	const categoriesSummary: TaxCategorySummary[] = [...categoryTotals.entries()]
		.map(([categoryId, data]) => ({
			categoryId,
			categoryName: data.category?.name ?? "Uncategorised",
			ato: data.category?.ato ?? "All other expenses",
			transactionCount: data.count,
			grossAmount: fromCents(data.gross),
			deductibleAmount: fromCents(data.deductible),
		}))
		.sort((a, b) => b.deductibleAmount - a.deductibleAmount);

	// -----------------------------------------------
	// Profit calculations
	// -----------------------------------------------

	const accountingProfit = incomeNet - expenseNet;
	const taxableProfit = incomeNet - deductible;

	// -----------------------------------------------
	// Return summary
	// -----------------------------------------------

	return {
		financialYear,

		income: {
			gross: fromCents(incomeGross),
			gst: fromCents(incomeGst),
			net: fromCents(incomeNet),
			transactionCount: sales.length,
		},

		expenses: {
			gross: fromCents(expenseGross),
			gst: fromCents(expenseGst),
			net: fromCents(expenseNet),
			deductible: fromCents(deductible),
			nonDeductible: fromCents(expenseNet - deductible),
			transactionCount: purchases.length,
		},

		profit: {
			accounting: fromCents(accountingProfit),
			taxable: fromCents(taxableProfit),
		},

		categories: categoriesSummary,

		readiness: {
			totalTransactions: yearTransactions.length,
			missingCategories,
			missingReceipts,
			categorisationComplete: missingCategories === 0,
			receiptsComplete: missingReceipts === 0,
		},
	};
};
