import type { Category, Tx } from "@/lib/types";

export type TaxYear = {
	year: number;
	start: string;
	end: string;
	label: string;
};

export type TaxCategorySummary = {
	categoryId: number | null;
	categoryName: string;
	ato: string;
	transactionCount: number;
	grossAmount: number;
	deductibleAmount: number;
};

export type TaxYearSummary = {
	financialYear: TaxYear;

	income: {
		gross: number;
		gst: number;
		net: number;
		transactionCount: number;
	};

	expenses: {
		gross: number;
		gst: number;
		net: number;
		deductible: number;
		nonDeductible: number;
		transactionCount: number;
	};

	profit: {
		accounting: number;
		taxable: number;
	};

	categories: TaxCategorySummary[];

	readiness: {
		totalTransactions: number;
		missingCategories: number;
		missingReceipts: number;
		categorisationComplete: boolean;
		receiptsComplete: boolean;
	};
};

export type TaxCalculationOptions = {
	gstRegistered: boolean;
	businessUse?: Record<number, number>;
	nonDeductible?: number[];
};

export type TaxTransaction = Tx & {
	category?: Category;
};

export type ChecklistItem = {
	id: number;
	key: string;
	title: string;
	description: string;
	completed: boolean;
	completedAt: Date | null;
	notes: string | null;
};
