"use client";

import { useMemo, useState } from "react";

import { CategoryReport } from "@/components/categories/CategoryReport";
import { ExportCard } from "@/components/ExportCard";
import { Row } from "@/components/form-bits";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { NativeSelect } from "@/components/ui/native-select";
import { Page } from "@/components/util/Page";

import { fmt, type PeriodKey, periods, useLedger } from "@/lib/ledger";
import { exportTransactionsCsv, getReportData } from "@/lib/reports";
import { statusStyles } from "@/lib/styles";

const PartyRows = ({ groups }: { groups: [string, number][] }) => {
	return groups.map(([party, amount]) => <Row key={party} a={party} b={fmt(amount)} />);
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
				<NativeSelect className="max-w-64" value={period} onChange={(e) => setPeriod(e.target.value as PeriodKey)}>
					{Object.entries(periodOptions).map(([key, value]) => (
						<option key={key} value={key}>
							{value[0]}
						</option>
					))}
				</NativeSelect>

				<Button variant="outline" onClick={() => exportTransactionsCsv(S.tx)}>
					Export CSV
				</Button>
			</div>

			{/* Profit and loss */}
			<Card>
				<CardHeader>
					<CardTitle>Profit &amp; loss</CardTitle>
				</CardHeader>

				<CardContent>
					<Row bold a="Income" />
					<PartyRows groups={salesByParty} />

					<Row bold a="Total income" b={fmt(income)} cls={statusStyles.pos} />

					<Row bold a="Expenses" />
					<PartyRows groups={purchasesByParty} />

					<Row bold a="Total expenses" b={fmt(expenses)} cls={statusStyles.neg} />

					<Row bold a="Net profit" b={fmt(profit)} />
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
						<Row a="GST collected on sales" b={fmt(gstCollected)} />

						<Row a="GST paid on purchases" b={fmt(gstPaid)} />

						<Row bold a={gstBalance >= 0 ? "Net GST payable" : "Net GST refundable"} b={fmt(Math.abs(gstBalance))} />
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
