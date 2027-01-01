"use client";

import type { PeriodKey, } from "@/lib/ledger";

import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { NativeSelect } from "@/components/ui/native-select";

import { CategoryReport } from "@/components/categories/CategoryReport";
import { ExportCard } from "@/components/ExportCard";
import { Page } from "@/components/util/Page";
import { SummaryRow } from "@/components/util/SummaryRow";

import { fmt, periods, useLedger } from "@/lib/ledger";
import { exportTransactionsCsv, getReportData } from "@/lib/reports";
import { statusStyles } from "@/lib/styles";

const PartyRows = ({ groups }: { groups: [string, number][] }) => {
  return groups.map(([party, amount]) => <SummaryRow key={party} label={party} value={fmt(amount)} />);
};

export const ReportsView = () => {
	const { S, settings } = useLedger();

	const periodOptions = periods();
	const [period, setPeriod] = useState<PeriodKey>("fy");

	const periodStart = periodOptions[period][1];

	const report = useMemo(
		() => getReportData(S.tx, periodStart, settings.gstRegistered),
		[S.tx, periodStart, settings.gstRegistered],
	);

	const { income, expenses, profit, gstCollected, gstPaid, gstBalance, salesByParty, purchasesByParty } = report;

	return (
		<Page title="Reports">
			{/* Period selection and export */}
			<div className="flex flex-wrap items-center gap-2">
				<NativeSelect className="max-w-64 bg-card" value={period} onChange={(e) => setPeriod(e.target.value as PeriodKey)}>
					{Object.entries(periodOptions).map(([key, value]) => (
						<option key={key} value={key}>
							{value[0]}
						</option>
					))}
				</NativeSelect>

				<Button onClick={() => exportTransactionsCsv(S.tx)}>
					Export CSV
				</Button>
			</div>

			{/* Profit and loss */}
			<Card>
				<CardHeader>
					<CardTitle>Profit &amp; loss</CardTitle>
				</CardHeader>

				<CardContent>
					<SummaryRow bold label="Income" />
					<PartyRows groups={salesByParty} />

					<SummaryRow bold label="Total income" value={fmt(income)} valueClassName={statusStyles.pos} />

					<SummaryRow bold label="Expenses" />
					<PartyRows groups={purchasesByParty} />

					<SummaryRow bold label="Total expenses" value={fmt(expenses)} valueClassName={statusStyles.neg} />

					<SummaryRow bold label="Net profit" value={fmt(profit)} />
				</CardContent>
			</Card>

			{/* GST summary */}
			{settings.gstRegistered && (
				<Card>
					<CardHeader>
						<CardTitle>
							GST summary{" "}
							<span className="text-sm font-normal text-muted-foreground">(estimate, not a lodged BAS)</span>
						</CardTitle>
					</CardHeader>

					<CardContent>
						<SummaryRow label="GST collected on sales" value={fmt(gstCollected)} />

						<SummaryRow label="GST paid on purchases" value={fmt(gstPaid)} />

						<SummaryRow bold label={gstBalance >= 0 ? "Net GST payable" : "Net GST refundable"} value={fmt(Math.abs(gstBalance))} />
					</CardContent>
				</Card>
			)}

			{/* Category breakdown */}
			<CategoryReport from={periodStart} />

			{/* Additional exports */}
			<ExportCard />
		</Page>
	);
};
