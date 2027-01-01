"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

import { categorySummary } from "@/lib/categories";
import { fmt, useLedger } from "@/lib/ledger";

type Summary = ReturnType<typeof categorySummary>;

// The table itself, kept separate so it can be rendered and tested without any app state
export function CategoryReportView({ s, registered }: { s: Summary; registered: boolean }) {
	const head = registered ? "Amount to claim (ex GST)" : "Amount to claim (incl GST)";
	return (
		<Card>
			<CardHeader>
				<CardTitle>Expenses by category</CardTitle>
			</CardHeader>
			<CardContent className="space-y-4">
				{s.byCategory.length === 0 ? (
					<p className="text-sm text-muted-foreground">No purchases in this period.</p>
				) : (
					<>
						{s.uncategorised && (
							<p className="rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-300">
								{s.uncategorised.count} {s.uncategorised.count === 1 ? "purchase has" : "purchases have"} no category
								yet ({fmt(s.uncategorised.amount)}). Set them on the Purchases page so they land in the right tax return
								item.
							</p>
						)}
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Category</TableHead>
									<TableHead>Tax return item</TableHead>
									<TableHead className="text-right">Purchases</TableHead>
									<TableHead className="text-right">GST</TableHead>
									<TableHead className="text-right">{head}</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{s.byCategory.map((r) => (
									<TableRow key={r.id ?? "none"}>
										<TableCell>{r.name}</TableCell>
										<TableCell className="text-muted-foreground">{r.ato || "—"}</TableCell>
										<TableCell className="text-right">{r.count}</TableCell>
										<TableCell className="text-right">{fmt(r.gst)}</TableCell>
										<TableCell className="text-right">{fmt(r.amount)}</TableCell>
									</TableRow>
								))}
								<TableRow className="font-semibold">
									<TableCell>Total</TableCell>
									<TableCell />
									<TableCell className="text-right">{s.byCategory.reduce((n, r) => n + r.count, 0)}</TableCell>
									<TableCell className="text-right">{fmt(s.gst)}</TableCell>
									<TableCell className="text-right">{fmt(s.total)}</TableCell>
								</TableRow>
							</TableBody>
						</Table>
						<div>
							<div className="mb-1 text-sm font-medium">By tax return item</div>
							{s.byAto.map((a) => (
								<div key={a.ato} className="flex justify-between gap-3 border-b py-1.5 text-sm last:border-0">
									<span>{a.ato}</span>
									<span>{fmt(a.amount)}</span>
								</div>
							))}
						</div>
						<p className="text-xs text-muted-foreground">
							These are the amounts you paid. Some claims, such as vehicle, home office and depreciation, follow their
							own methods, so your tax agent may adjust them.
						</p>
					</>
				)}
			</CardContent>
		</Card>
	);
}

export function CategoryReport({ from }: { from: string }) {
	const { S, settings } = useLedger();
	const s = categorySummary(
		S.tx.filter((t) => t.type === "bill" && t.date >= from),
		S.categories,
		settings.gstRegistered,
	);
	return <CategoryReportView s={s} registered={settings.gstRegistered} />;
}
