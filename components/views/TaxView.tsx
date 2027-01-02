import { TaxDashboard } from "@/components/tax/TaxDashboard";
import { TaxYearSelector } from "@/components/tax/TaxYearSelector";

import { getTaxDashboardData } from "@/lib/tax/dashboard";
import { getTaxFinancialYearSelection } from "@/lib/tax/financial-year-selection";

type TaxPageProps = {
	searchParams: Promise<{
		year?: string;
	}>;
};

export const TaxView = async ({ searchParams }: TaxPageProps) => {
	const params = await searchParams;

	const { selectedYear, financialYear, options } = getTaxFinancialYearSelection(params.year);

	const data = await getTaxDashboardData(selectedYear);

	return (
		<main className="container mx-auto max-w-7xl px-4 py-8">
			<div className="mb-8 flex flex-wrap items-center justify-between gap-4">
				<div>
					<h1 className="text-2xl font-semibold tracking-tight">Tax Time</h1>

					<p className="mt-1 text-sm text-muted-foreground">Your business tax overview for FY{financialYear.label}.</p>
				</div>

				<TaxYearSelector value={selectedYear} options={options} />
			</div>

			<TaxDashboard
				summary={data.summary}
				openBankLines={data.openBankLines}
				checklist={data.checklist}
				gstRegistered={data.gstRegistered}
			/>
		</main>
	);
};
