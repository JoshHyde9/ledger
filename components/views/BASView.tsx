"use client";

import { useMemo, useState } from "react";
import { BASLabelRow } from "@/components/bas/BASLabelRow";
import { BASSummary } from "@/components/bas/BASSummary";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";

import { calculateBAS } from "@/lib/bas";
import { useLedger } from "@/lib/ledger";

function quarterDates(year: number, quarter: number) {
	const startMonth = 6 + (quarter - 1) * 3;

	const start = new Date(year, startMonth, 1);
	const end = new Date(year, startMonth + 3, 0);

	const iso = (d: Date) =>
		`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

	return {
		start: iso(start),
		end: iso(end),
	};
}

export function BASView() {
	const { S, settings } = useLedger();

	const now = new Date();
	const initialYear = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;

	const [year, setYear] = useState(initialYear);
	const [quarter, setQuarter] = useState(Math.floor(((now.getMonth() + 6) % 12) / 3) + 1);
	const [payg, setPayg] = useState(0);

	const period = quarterDates(year, quarter);

	const sales = S.tx.filter((t) => t.type === "inv");
	const purchases = S.tx.filter((t) => t.type === "bill");

	const result = useMemo(
		() =>
			calculateBAS({
				sales,
				purchases,
				paygInstalments: payg,
				start: period.start,
				end: period.end,
			}),
		[sales, purchases, period.start, period.end, payg],
	);

	if (!settings.gstRegistered) {
		return (
			<Card>
				<CardContent className="py-10 text-center">
					<h2 className="font-semibold">BAS unavailable</h2>
					<p className="mt-2 text-sm text-muted-foreground">
						You must be registered for GST to access BAS preparation.
					</p>
				</CardContent>
			</Card>
		);
	}

	return (
		<div className="space-y-6">
			<div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<h1 className="text-2xl font-bold tracking-tight">Business Activity Statement</h1>
					<p className="text-sm text-muted-foreground">Prepare and review your GST reporting.</p>
				</div>

				<Button variant="outline" onClick={() => window.print()}>
					Print BAS worksheet
				</Button>
			</div>

			<Card>
				<CardHeader>
					<CardTitle>Reporting period</CardTitle>
				</CardHeader>

				<CardContent className="grid gap-4 sm:grid-cols-2">
					<div className="space-y-2">
						<Label className="text-sm font-medium">Financial year</Label>
						<Select value={String(year)} onValueChange={(v: string) => setYear(Number(v))}>
							<SelectTrigger>
								<SelectValue />
							</SelectTrigger>
							<SelectContent className="bg-accent">
								{Array.from({ length: 5 }, (_, i) => initialYear - i).map((y) => (
									<SelectItem key={y} value={String(y)}>
										{y}–{String(y + 1).slice(-2)}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>

					<div className="space-y-2">
						<Label className="text-sm font-medium">Quarter</Label>
						<Select value={String(quarter)} onValueChange={(v: string) => setQuarter(Number(v))}>
							<SelectTrigger>
								<SelectValue />
							</SelectTrigger>
							<SelectContent className="bg-accent">
								<SelectItem value="1">Q1 · July – September</SelectItem>
								<SelectItem value="2">Q2 · October – December</SelectItem>
								<SelectItem value="3">Q3 · January – March</SelectItem>
								<SelectItem value="4">Q4 · April – June</SelectItem>
							</SelectContent>
						</Select>
					</div>
				</CardContent>
			</Card>

			<div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
				<Card>
					<CardHeader>
						<CardTitle>BAS details</CardTitle>
						<p className="text-sm text-muted-foreground">
							{period.start} to {period.end}
						</p>
					</CardHeader>

					<CardContent>
						<BASLabelRow code="G1" label="Total sales" description="GST-inclusive sales" amount={result.sales} />

						<BASLabelRow code="1A" label="GST on sales" amount={Math.floor(result.gstCollected)} />

						<BASLabelRow code="1B" label="GST on purchases" amount={Math.floor(result.gstPaid)} />

						<Separator className="my-4" />

						<BASLabelRow
							code="5A"
							label="PAYG income tax instalment"
							description="Enter the amount advised by the ATO."
							amount={payg}
							editable
							onChange={setPayg}
						/>

						<p className="mt-3 text-xs text-muted-foreground">
							PAYG withholding and other BAS obligations are not included.
						</p>
					</CardContent>
				</Card>

				<BASSummary
					gstCollected={Math.floor(result.gstCollected)}
					gstPaid={Math.floor(result.gstPaid)}
					paygInstalments={payg}
				/>
			</div>

			<Card>
				<CardHeader>
					<CardTitle>Transaction overview</CardTitle>
					<p className="text-sm text-muted-foreground">Transactions included in this reporting period.</p>
				</CardHeader>

				<CardContent className="grid gap-4 sm:grid-cols-2">
					<div>
						<p className="text-sm text-muted-foreground">Sales invoices</p>
						<p className="text-2xl font-semibold">{result.transactions.sales}</p>
					</div>

					<div>
						<p className="text-sm text-muted-foreground">Purchases</p>
						<p className="text-2xl font-semibold">{result.transactions.purchases}</p>
					</div>
				</CardContent>
			</Card>

			<p className="text-xs text-muted-foreground">
				This is a preparation estimate based on recorded Ledger transactions. Review all figures, adjustments and
				supporting records before lodging your BAS with the ATO.
			</p>
		</div>
	);
}
