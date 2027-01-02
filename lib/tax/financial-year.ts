/**
 * Australian financial-year utilities.
 *
 * Australian financial years run from 1 July to 30 June.
 *
 * Example:
 * FY2026-27:
 *   Start: 2026-07-01
 *   End:   2027-06-30
 */

export type FinancialYear = {
	startYear: number;
	endYear: number;
	label: string;
	startDate: string;
	endDate: string;
	endExclusive: string;
};

/**
 * Formats a date as YYYY-MM-DD using local date values.
 *
 * Avoids timezone-related date shifts from toISOString().
 */
export const formatDateOnly = (date: Date) => {
	const year = date.getFullYear();
	const month = String(date.getMonth() + 1).padStart(2, "0");
	const day = String(date.getDate()).padStart(2, "0");

	return `${year}-${month}-${day}`;
}

/**
 * Determines which Australian financial year a date belongs to.
 *
 * A date on or after 1 July belongs to the financial
 * year ending the following calendar year.
 */
export const getFinancialYearStart = (date: Date) => {
	const year = date.getFullYear();
	const month = date.getMonth();

	return month >= 6 ? year : year - 1;
}

/**
 * Creates a financial-year object from its starting year.
 *
 * Example: getFinancialYear(2026)
 * Returns FY2026-27.
 */
export const getFinancialYear = (startYear: number): FinancialYear => {
	if (!Number.isInteger(startYear) || startYear < 1900) {
		throw new Error("Invalid financial year.");
	}

	const endYear = startYear + 1;

	return {
		startYear,
		endYear,
		label: `${startYear}-${String(endYear).slice(-2)}`,
		startDate: `${startYear}-07-01`,
		endDate: `${endYear}-06-30`,
		endExclusive: `${endYear}-07-01`,
	};
}

/**
 * Determines the financial year containing a given date.
 */
export const getFinancialYearForDate = (date: Date) => {
	return getFinancialYear(getFinancialYearStart(date));
}

/**
 * Returns the current Australian financial year.
 */
export const getCurrentFinancialYear = (now: Date = new Date()) => {
	return getFinancialYearForDate(now);
}

/**
 * Returns a list of financial years for selectors.
 *
 * By default, includes the current financial year and
 * the previous five financial years.
 */
export const getFinancialYearOptions = (previousYears = 5, futureYears = 0, now: Date = new Date()) => {
	if (previousYears < 0 || futureYears < 0) {
		throw new Error("Financial-year ranges cannot be negative.");
	}

	const currentYear = getFinancialYearStart(now);
	const years: FinancialYear[] = [];

	for (let year = currentYear - previousYears; year <= currentYear + futureYears; year++) {
		years.push(getFinancialYear(year));
	}

	return years.reverse();
}

/**
 * Checks whether a date-only string belongs to a financial year.
 *
 * Uses YYYY-MM-DD string comparisons, which work
 * chronologically for consistently formatted dates.
 */
export const isDateInFinancialYear = (date: string, financialYear: FinancialYear) => {
	return date >= financialYear.startDate && date < financialYear.endExclusive;
}

/**
 * Returns the financial year containing a YYYY-MM-DD date.
 */
export const getFinancialYearFromDateString = (date: string) => {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
		throw new Error("Invalid date. Expected YYYY-MM-DD.");
	}

	const [year, month, day] = date.split("-").map(Number);
	const parsed = new Date(year, month - 1, day);

	if (parsed.getFullYear() !== year || parsed.getMonth() !== month - 1 || parsed.getDate() !== day) {
		throw new Error("Invalid calendar date.");
	}

	return getFinancialYearForDate(parsed);
}
