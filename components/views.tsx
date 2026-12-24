"use client";
import { useState } from "react";

import { CategoryReport } from "@/components/categories/CategoryReport";
import { ExportCard } from "@/components/ExportCard";
import { Page, Row } from "@/components/form-bits";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { NativeSelect } from "@/components/ui/native-select";
import { fmt, gst, net, type PeriodKey, periods, status, sum, useLedger } from "@/lib/ledger";
import { statusStyles } from "@/lib/styles";
import type { Tx } from "@/lib/types";

/* ---------- Reports ---------- */
function exportCsv(tx: Tx[]) {
	const r = [["Ref", "Type", "Party", "Description", "Date", "Due", "Status", "Net", "GST", "Total"]].concat(
		tx.map((t) => [
			t.ref,
			t.type === "inv" ? "Sale" : "Purchase",
			t.party,
			t.desc,
			t.date,
			t.due,
			status(t),
			net(t).toFixed(2),
			gst(t).toFixed(2),
			t.amt.toFixed(2),
		]),
	);
	const blob = new Blob(
		[r.map((x) => x.map((c) => '"' + String(c || "").replace(/"/g, '""') + '"').join(",")).join("\n")],
		{ type: "text/csv" },
	);
	const a = document.createElement("a");
	a.href = URL.createObjectURL(blob);
	a.download = "ledger.csv";
	a.click();
}

export function Reports() {
	const { S } = useLedger(),
		P = periods(),
		[per, setPer] = useState<PeriodKey>("fy");
	const f = S.tx.filter((t) => t.date >= P[per][1]),
		inv = f.filter((t) => t.type === "inv"),
		bil = f.filter((t) => t.type === "bill");
	const grp = (a: Tx[]) => {
		const m: Record<string, number> = {};
		a.forEach((t) => (m[t.party] = (m[t.party] || 0) + net(t)));
		return Object.entries(m).sort((a, b) => b[1] - a[1]);
	};
	const Rows = ({ a }: { a: Tx[] }) => grp(a).map(([n, v]) => <Row key={n} a={n} b={fmt(v)} />);
	const I = sum(inv, net),
		E = sum(bil, net),
		gc = sum(inv, gst),
		gp = sum(bil, gst);
	return (
		<Page title="Reports">
			<div className="flex flex-wrap items-center gap-2">
				<NativeSelect className="max-w-64" value={per} onChange={(e) => setPer(e.target.value as PeriodKey)}>
					{Object.entries(P).map(([k, v]) => (
						<option key={k} value={k}>
							{v[0]}
						</option>
					))}
				</NativeSelect>
				<Button variant="outline" onClick={() => exportCsv(S.tx)}>
					Export CSV
				</Button>
			</div>
			<Card>
				<CardHeader>
					<CardTitle>Profit &amp; loss</CardTitle>
				</CardHeader>
				<CardContent>
					<Row bold a="Income" />
					<Rows a={inv} />
					<Row bold a="Total income" b={fmt(I)} cls={statusStyles.pos} />
					<Row bold a="Expenses" />
					<Rows a={bil} />
					<Row bold a="Total expenses" b={fmt(E)} cls={statusStyles.neg} />
					<Row bold a="Net profit" b={fmt(I - E)} />
				</CardContent>
			</Card>
			<Card>
				<CardHeader>
					<CardTitle>
						GST summary <span className="text-sm font-normal text-muted-foreground">(estimate, not a lodged BAS)</span>
					</CardTitle>
				</CardHeader>
				<CardContent>
					<Row a="GST collected on sales" b={fmt(gc)} />
					<Row a="GST paid on purchases" b={fmt(gp)} />
					<Row bold a={gc >= gp ? "Net GST payable" : "Net GST refundable"} b={fmt(Math.abs(gc - gp))} />
				</CardContent>
			</Card>
			<CategoryReport from={P[per][1]} />
			<ExportCard />
		</Page>
	);
}
