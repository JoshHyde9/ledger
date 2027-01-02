import type { ChecklistItem, TaxYearSummary } from "@/lib/tax/types";

import { TaxPreparationChecklist } from "@/components/tax/TaxPreparationChecklist";

import { statusStyles } from "@/lib/styles";
import { cn } from "@/lib/utils";

type TaxDashboardProps = {
	summary: TaxYearSummary;
	openBankLines: number;
	gstRegistered: boolean;
	checklist: ChecklistItem[];
};

const currency = new Intl.NumberFormat("en-AU", {
	style: "currency",
	currency: "AUD",
	maximumFractionDigits: 2,
});

const money = (value: number) => currency.format(value);

export const TaxDashboard = ({ summary, openBankLines, gstRegistered, checklist }: TaxDashboardProps) => {
	return (
		<div className="space-y-6">
			{/* Financial overview */}
			<section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
				<SummaryCard
					title="Total income"
					value={money(summary.income.gross)}
					description={`${summary.income.transactionCount} sales`}
				/>

				<SummaryCard
					title="Total expenses"
					value={money(summary.expenses.gross)}
					description={`${summary.expenses.transactionCount} purchases`}
				/>

				<SummaryCard
					title="Accounting profit"
					value={money(summary.profit.accounting)}
					description="Income less expenses"
					positive
				/>

				<SummaryCard title="Taxable profit" value={money(summary.profit.taxable)} description="After tax adjustments" />
			</section>

			{/* Income and expenses */}
			<section className="grid gap-6 lg:grid-cols-2">
				<IncomeExpenseCard summary={summary} />

				<TaxReadinessCard summary={summary} openBankLines={openBankLines} />
			</section>

			{/* Checklist */}
			<TaxPreparationChecklist items={checklist} />

			{/* Deduction categories */}
			<ExpenseCategoryCard summary={summary} />

			{/* GST */}
			{gstRegistered && <GSTSummaryCard summary={summary} />}
		</div>
	);
};

const SummaryCard = ({
	title,
	value,
	description,
	positive = false,
}: {
	title: string;
	value: string;
	description: string;
	positive?: boolean;
}) => {
	return (
		<div className="rounded-xl border bg-card p-5">
			<p className="text-sm text-muted-foreground">{title}</p>

			<p className={cn("mt-2 text-2xl font-semibold tracking-tight tabular-nums", positive && statusStyles.pos)}>
				{value}
			</p>

			<p className="mt-1 text-xs text-muted-foreground">{description}</p>
		</div>
	);
};

const IncomeExpenseCard = ({ summary }: { summary: TaxYearSummary }) => {
	const max = Math.max(summary.income.gross, summary.expenses.gross, 1);

	const incomeWidth = (summary.income.gross / max) * 100;
	const expenseWidth = (summary.expenses.gross / max) * 100;

	return (
		<div className="rounded-xl border bg-card p-5">
			<div className="mb-6">
				<h2 className="font-semibold">Income & expenses</h2>
				<p className="text-sm text-muted-foreground">Financial activity for this financial year.</p>
			</div>

			<div className="space-y-6">
				<ComparisonBar label="Income" value={summary.income.gross} width={incomeWidth} color="bg-emerald-500" />

				<ComparisonBar label="Expenses" value={summary.expenses.gross} width={expenseWidth} color="bg-amber-500" />
			</div>

			<div className="mt-6 grid grid-cols-2 gap-4 border-t pt-4">
				<div>
					<p className="text-xs text-muted-foreground">Deductible expenses</p>
					<p className="mt-1 font-semibold tabular-nums">{money(summary.expenses.deductible)}</p>
				</div>

				<div>
					<p className="text-xs text-muted-foreground">Non-deductible expenses</p>
					<p className="mt-1 font-semibold tabular-nums">{money(summary.expenses.nonDeductible)}</p>
				</div>
			</div>
		</div>
	);
};

const ComparisonBar = ({
	label,
	value,
	width,
	color,
}: {
	label: string;
	value: number;
	width: number;
	color: string;
}) => {
	return (
		<div className="space-y-2">
			<div className="flex items-center justify-between gap-4">
				<span className="text-sm font-medium">{label}</span>
				<span className="text-sm font-semibold tabular-nums">{money(value)}</span>
			</div>

			<div className="h-2.5 overflow-hidden rounded-full bg-muted">
				<div className={cn("h-full rounded-full", color)} style={{ width: `${width}%` }} />
			</div>
		</div>
	);
};

const TaxReadinessCard = ({ summary, openBankLines }: { summary: TaxYearSummary; openBankLines: number }) => {
	const checks = [
		{
			label: "Expense categorisation",
			complete: summary.readiness.categorisationComplete,
			detail: summary.readiness.missingCategories
				? `${summary.readiness.missingCategories} transactions need categorising`
				: "All transactions categorised",
		},
		{
			label: "Supporting receipts",
			complete: summary.readiness.receiptsComplete,
			detail: summary.readiness.missingReceipts
				? `${summary.readiness.missingReceipts} receipts missing`
				: "All required receipts attached",
		},
	];

	const completeCount = checks.filter((check) => check.complete).length;

	return (
		<div className="rounded-xl border bg-card p-5">
			<div className="mb-5">
				<h2 className="font-semibold">Tax preparation</h2>
				<p className="text-sm text-muted-foreground">Record-keeping checks for this financial year.</p>
			</div>

			<div className="mb-5 flex items-center justify-between">
				<span className="text-sm text-muted-foreground">Record checks completed</span>
				<span className="text-sm font-semibold tabular-nums">
					{completeCount} / {checks.length}
				</span>
			</div>

			<div className="mb-5 flex gap-1.5">
				{checks.map((check) => (
					<div
						key={check.label}
						className={cn("h-2 flex-1 rounded-full", check.complete ? "bg-emerald-500" : "bg-amber-500")}
					/>
				))}
			</div>

			<div className="divide-y">
				{checks.map((check) => (
					<div key={check.label} className="flex items-center justify-between gap-3 py-3">
						<div className="min-w-0">
							<p className="text-sm font-medium">{check.label}</p>
							<p className="text-xs text-muted-foreground">{check.detail}</p>
						</div>

						<StatusBadge complete={check.complete} />
					</div>
				))}

				<div className="flex items-center justify-between gap-3 py-3">
					<div>
						<p className="text-sm font-medium">Bank reconciliation</p>
						<p className="text-xs text-muted-foreground">
							{openBankLines === 0 ? "No outstanding bank lines" : `${openBankLines} bank lines outstanding`}
						</p>
					</div>

					<StatusBadge complete={openBankLines === 0} />
				</div>
			</div>

			<p className="mt-4 text-xs text-muted-foreground">
				These checks indicate record-keeping completeness, not confirmation that your tax return is ready to lodge.
			</p>
		</div>
	);
};

const StatusBadge = ({ complete }: { complete: boolean }) => {
	return (
		<span
			className={cn(
				"shrink-0 rounded-full px-2.5 py-1 text-xs font-medium",
				complete ? "bg-emerald-500/10" : "bg-amber-500/10",
				complete ? statusStyles.pos : statusStyles.warn,
			)}
		>
			{complete ? "Complete" : "Review"}
		</span>
	);
};

const ExpenseCategoryCard = ({ summary }: { summary: TaxYearSummary }) => {
	const categories = [...summary.categories]
		.filter((category) => category.deductibleAmount > 0)
		.sort((a, b) => b.deductibleAmount - a.deductibleAmount);

	const max = Math.max(...categories.map((category) => category.deductibleAmount), 1);

	return (
		<div className="rounded-xl border bg-card p-5">
			<div className="mb-6">
				<h2 className="font-semibold">Expense breakdown</h2>
				<p className="text-sm text-muted-foreground">Deductible expenses grouped by ATO category.</p>
			</div>

			{categories.length === 0 ? (
				<p className="py-6 text-center text-sm text-muted-foreground">
					No deductible expenses recorded for this financial year.
				</p>
			) : (
				<div className="space-y-5">
					{categories.map((category) => (
						<div key={`${category.categoryId ?? "uncategorised"}-${category.ato}`} className="space-y-2">
							<div className="flex items-start justify-between gap-4">
								<div className="min-w-0">
									<p className="text-sm font-medium">{category.categoryName}</p>
									<p className="text-xs text-muted-foreground">
										{category.ato} · {category.transactionCount} transactions
									</p>
								</div>

								<p className="shrink-0 text-sm font-semibold tabular-nums">{money(category.deductibleAmount)}</p>
							</div>

							<div className="h-2 overflow-hidden rounded-full bg-muted">
								<div
									className="h-full rounded-full bg-primary"
									style={{
										width: `${(category.deductibleAmount / max) * 100}%`,
									}}
								/>
							</div>
						</div>
					))}
				</div>
			)}
		</div>
	);
};

const GSTSummaryCard = ({ summary }: { summary: TaxYearSummary }) => {
	const netGST = summary.income.gst - summary.expenses.gst;

	return (
		<div className="rounded-xl border bg-card p-5">
			<div className="mb-5">
				<h2 className="font-semibold">GST overview</h2>
				<p className="text-sm text-muted-foreground">GST recorded across this financial year.</p>
			</div>

			<div className="grid gap-4 sm:grid-cols-3">
				<div>
					<p className="text-sm text-muted-foreground">GST collected</p>
					<p className="mt-1 text-xl font-semibold tabular-nums">{money(summary.income.gst)}</p>
				</div>

				<div>
					<p className="text-sm text-muted-foreground">GST paid</p>
					<p className="mt-1 text-xl font-semibold tabular-nums">{money(summary.expenses.gst)}</p>
				</div>

				<div>
					<p className="text-sm text-muted-foreground">Net GST position</p>
					<p
						className={cn("mt-1 text-xl font-semibold tabular-nums", netGST >= 0 ? statusStyles.pos : statusStyles.neg)}
					>
						{money(netGST)}
					</p>
					<p className="mt-1 text-xs text-muted-foreground">{netGST >= 0 ? "Net payable" : "Net refundable"}</p>
				</div>
			</div>
		</div>
	);
};
