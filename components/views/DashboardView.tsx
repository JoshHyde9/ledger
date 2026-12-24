import Link from "next/link";
import { useMemo } from "react";

import { Grid, Page, Row } from "@/components/form-bits";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyCard } from "@/components/util/EmptyCard";
import { StatCard } from "@/components/util/StatCard";

import { getDashboardData } from "@/lib/dashboard-calcs";
import { fmt, useLedger } from "@/lib/ledger";
import { statusStyles } from "@/lib/styles";

export const DashboardView = () => {
	const { S, A, settings } = useLedger();

	const {
		outstandingInvoiceTotal,
		overdueInvoiceCount,
		taxTransferTotal,
		bankLinesToReconcile,
		outstandingBillTotal,
		outstandingBillCount,
		incomeThisFY,
		profitThisFY,
		monthlyActivity,
		maxMonthlyAmount,
		recentTransactions,
	} = useMemo(() => getDashboardData(S.tx, S.bank, settings.gstRegistered), [S.tx, S.bank, settings.gstRegistered]);

	return (
		<Page title="Dashboard">
			{!S.tx.length && (
				<Card>
					<CardContent>
						<EmptyCard>
							No transactions yet. Add an invoice under Sales or a bill under Purchases, or{" "}
							<Button size="sm" className="ml-1" onClick={A.sample}>
								load sample data
							</Button>
						</EmptyCard>
					</CardContent>
				</Card>
			)}
			<Grid>
				<StatCard
					label="Owed to you"
					value={fmt(outstandingInvoiceTotal)}
					sub={`${overdueInvoiceCount} overdue`}
					subCls={overdueInvoiceCount ? statusStyles.neg : ""}
				/>
				<StatCard
					label="To move to tax account"
					value={fmt(taxTransferTotal)}
					cls={taxTransferTotal ? statusStyles.warn : statusStyles.pos}
					sub={
						<Link href="/transfers" className="text-primary hover:underline">
							View list
						</Link>
					}
				/>
				<StatCard
					label="Bank lines to reconcile"
					value={bankLinesToReconcile}
					cls={bankLinesToReconcile ? statusStyles.warn : statusStyles.pos}
					sub={
						<Link href="/bank" className="text-primary hover:underline">
							Reconcile now
						</Link>
					}
				/>
				<StatCard label="Bills to pay" value={fmt(outstandingBillTotal)} sub={`${outstandingBillCount} outstanding`} />
				<StatCard label="Income this FY" value={fmt(incomeThisFY)} cls={statusStyles.pos} />
				<StatCard label="Profit this FY" value={fmt(profitThisFY)} />
			</Grid>
			<Card>
				<CardHeader>
					<CardTitle>
						Income vs expenses{" "}
						<span className="text-sm font-normal text-muted-foreground">(green / red, last 6 months)</span>
					</CardTitle>
				</CardHeader>
				<CardContent>
					<svg viewBox="0 0 600 190" width="100%" role="img" aria-label="Income and expenses, last 6 months">
						{monthlyActivity.map(({ month, label, income, expenses }, i) => {
							const x = 20 + i * 95;
							const incomeHeight = (income / maxMonthlyAmount) * 140;
							const expenseHeight = (expenses / maxMonthlyAmount) * 140;

							return (
								<g key={month}>
									<rect
										x={x}
										y={150 - incomeHeight}
										width="30"
										height={incomeHeight}
										rx="3"
										className="fill-emerald-500"
									/>

									<rect
										x={x + 34}
										y={150 - expenseHeight}
										width="30"
										height={expenseHeight}
										rx="3"
										className="fill-red-500"
									/>

									<text x={x + 32} y="170" textAnchor="middle" fontSize="12" className="fill-muted-foreground">
										{label}
									</text>
								</g>
							);
						})}
					</svg>
				</CardContent>
			</Card>
			<Card>
				<CardHeader>
					<CardTitle>Recent activity</CardTitle>
				</CardHeader>
				<CardContent>
					{recentTransactions.length ? (
						recentTransactions.map((t) => {
							const isIncome = t.type === "inv";

							return (
								<Row
									key={t.id}
									a={`${t.ref} · ${t.party}`}
									b={`${isIncome ? "+" : "−"}${fmt(t.amt)}`}
									cls={isIncome ? statusStyles.pos : statusStyles.neg}
								/>
							);
						})
					) : (
						<EmptyCard>Nothing yet</EmptyCard>
					)}
				</CardContent>
			</Card>
		</Page>
	);
};
