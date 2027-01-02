import { getCurrentFinancialYear, getFinancialYear, getFinancialYearOptions } from "@/lib/tax/financial-year";

const PREVIOUS_FINANCIAL_YEARS = 5;

export const getTaxFinancialYearSelection = (requestedYear?: string) => {
	const options = getFinancialYearOptions(PREVIOUS_FINANCIAL_YEARS, 0);

	const currentYear = getCurrentFinancialYear().startYear;

	const validYear = requestedYear && /^\d{4}$/.test(requestedYear) ? Number(requestedYear) : null;

	const selectedYear =
		validYear !== null && options.some((option) => option.startYear === validYear) ? validYear : currentYear;

	return {
		selectedYear,
		financialYear: getFinancialYear(selectedYear),
		options,
	};
};
