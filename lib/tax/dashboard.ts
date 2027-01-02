import { getSettings } from "@/db/queries";
import { getTaxDashboardRecords } from "@/db/queries/tax";
import { calculateTaxYear } from "@/lib/tax/calculations";
import { getCurrentFinancialYear } from "@/lib/tax/financial-year";

export async function getTaxDashboardData(financialYear: number = getCurrentFinancialYear().startYear) {
	const [records, settings] = await Promise.all([getTaxDashboardRecords(financialYear), getSettings()]);

	const summary = calculateTaxYear({
		transactions: records.transactions,
		categories: records.categories,
		year: financialYear + 1,
		options: {
			gstRegistered: settings.gstRegistered,
		},
	});

	return {
		summary,
		review: records.review,
		checklist: records.checklist,
		openBankLines: records.openBankLines,
		gstRegistered: settings.gstRegistered,
	};
}
