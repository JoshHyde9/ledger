"use client";
import Link from "next/link";
import { type ChangeEvent, type ReactNode, useState } from "react";

import { CategoryReport } from "@/components/categories/CategoryReport";
import { ExportCard } from "@/components/ExportCard";
import { Field, FormGrid, Page, Row } from "@/components/form-bits";
import { InvoiceForm } from "@/components/InvoiceForm";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatCard } from "@/components/util/StatCard";
import { fmt, gst, net, type PeriodKey, pad, periods, status, sum, today, useLedger } from "@/lib/ledger";

import { statusStyles } from "@/lib/styles";
import { asideTotal } from "@/lib/tax";

import type { Tx, TxType } from "@/lib/types";

const Grid = ({ children }: { children: ReactNode }) => (
	<div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3">{children}</div>
);
const Empty = ({ children }: { children: ReactNode }) => (
	<div className="p-4 text-center text-muted-foreground">{children}</div>
);

/* ---------- Dashboard ---------- */
export function Dashboard() {
	const { S, A } = useLedger(),
		P = periods();
	const inv = S.tx.filter((t) => t.type === "inv"),
		bil = S.tx.filter((t) => t.type === "bill");
	const owed = inv.filter((t) => !t.paid),
		pay = bil.filter((t) => !t.paid),
		od = owed.filter((t) => status(t) === "Overdue");
	const fy = (t: Tx) => t.date >= P.fy[1],
		open = S.bank.filter((b) => b.st === "open").length;
	const toMove = sum(
		S.bank.filter((b) => b.aside && !b.transferredOn),
		(b) => (b.aside ? asideTotal(b.aside) : 0),
	);
	const D = new Date();
	const months = [...Array(6)].map((_, i) => {
		const d = new Date(D.getFullYear(), D.getMonth() - 5 + i, 1);
		return d.getFullYear() + "-" + pad(d.getMonth() + 1);
	});
	const inc = months.map((m) =>
			sum(
				inv.filter((t) => t.date.startsWith(m)),
				net,
			),
		),
		exp = months.map((m) =>
			sum(
				bil.filter((t) => t.date.startsWith(m)),
				net,
			),
		);
	const mx = Math.max(1, ...inc, ...exp),
		rec = [...S.tx].sort((a, b) => b.id - a.id).slice(0, 6);
	return (
		<Page title="Dashboard">
			{!S.tx.length && (
				<Card>
					<CardContent>
						<Empty>
							No transactions yet. Add an invoice under Sales or a bill under Purchases, or{" "}
							<Button size="sm" className="ml-1" onClick={A.sample}>
								load sample data
							</Button>
						</Empty>
					</CardContent>
				</Card>
			)}
			<Grid>
				<StatCard
					label="Owed to you"
					value={fmt(sum(owed, (t) => t.amt))}
					sub={od.length + " overdue"}
					subCls={od.length ? statusStyles.neg : ""}
				/>
				<StatCard
					label="To move to tax account"
					value={fmt(toMove)}
					cls={toMove ? statusStyles.warn : statusStyles.pos}
					sub={
						<Link href="/transfers" className="text-primary hover:underline">
							View list
						</Link>
					}
				/>
				<StatCard
					label="Bank lines to reconcile"
					value={open}
					cls={open ? statusStyles.warn : statusStyles.pos}
					sub={
						<Link href="/bank" className="text-primary hover:underline">
							Reconcile now
						</Link>
					}
				/>
				<StatCard label="Bills to pay" value={fmt(sum(pay, (t) => t.amt))} sub={`${pay.length} outstanding`} />
				<StatCard label="Income this FY (ex GST)" value={fmt(sum(inv.filter(fy), net))} cls={statusStyles.pos} />
				<StatCard label="Profit this FY" value={fmt(sum(inv.filter(fy), net) - sum(bil.filter(fy), net))} />
			</Grid>
			<Card>
				<CardHeader>
					<CardTitle>
						Income vs expenses{" "}
						<span className="text-sm font-normal text-muted-foreground">(green / red, last 6 months)</span>
					</CardTitle>
				</CardHeader>
				<CardContent>
					<svg viewBox="0 0 600 190" width="100%" role="img" aria-label="Income and expenses, last six months">
						{months.map((m, i) => {
							const x = 20 + i * 95,
								h1 = (inc[i] / mx) * 140,
								h2 = (exp[i] / mx) * 140;
							return (
								<g key={m}>
									<rect x={x} y={150 - h1} width="30" height={h1} rx="3" className="fill-emerald-500" />
									<rect x={x + 34} y={150 - h2} width="30" height={h2} rx="3" className="fill-red-500" />
									<text x={x + 32} y="170" textAnchor="middle" fontSize="12" className="fill-muted-foreground">
										{new Date(m + "-01").toLocaleString("en-AU", { month: "short" })}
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
					{rec.length ? (
						rec.map((t) => (
							<Row
								key={t.id}
								a={t.ref + " · " + t.party}
								b={(t.type === "inv" ? "+" : "−") + fmt(t.amt)}
								cls={t.type === "inv" ? statusStyles.pos : statusStyles.neg}
							/>
						))
					) : (
						<Empty>Nothing yet</Empty>
					)}
				</CardContent>
			</Card>
		</Page>
	);
}

/* ---------- Sales & Purchases ---------- */
function List({ type }: { type: TxType }) {
	const { S, A } = useLedger(),
		inv = type === "inv";
	const blank = () => ({
		party: "",
		desc: "",
		date: today(),
		due: new Date(Date.now() + 12096e5).toISOString().slice(0, 10),
		amt: "",
		gst: true,
	});
	const [f, setF] = useState(blank),
		[err, setErr] = useState("");
	const set = (k: string) => (e: ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
	const save = () => {
		const amt = parseFloat(f.amt);
		if (!f.party.trim() || !(amt > 0) || !f.date) {
			setErr("Please enter a name, date and amount.");
			return;
		}
		A.addTx({ type, party: f.party.trim(), desc: f.desc, date: f.date, due: f.due, amt, gst: f.gst });
		setF(blank());
		setErr("");
	};
	const rows = S.tx.filter((t) => t.type === type).sort((a, b) => b.date.localeCompare(a.date));
	return (
		<Page title={inv ? "Sales invoices" : "Purchases & bills"}>
			{inv ? (
				<InvoiceForm />
			) : (
				<Card>
					<CardHeader>
						<CardTitle>New {inv ? "invoice" : "bill"}</CardTitle>
					</CardHeader>
					<CardContent>
						<FormGrid>
							<Field l={inv ? "Customer" : "Supplier"}>
								<Input value={f.party} onChange={set("party")} />
							</Field>
							<Field l="Description">
								<Input value={f.desc} onChange={set("desc")} />
							</Field>
							<Field l="Date">
								<Input type="date" value={f.date} onChange={set("date")} />
							</Field>
							<Field l="Due date">
								<Input type="date" value={f.due} onChange={set("due")} />
							</Field>
							<Field l="Total (AUD)">
								<Input type="number" step="0.01" min="0" value={f.amt} onChange={set("amt")} />
							</Field>
							<div className="grid gap-2">
								<Label className="font-normal">
									<Checkbox checked={f.gst} onCheckedChange={(v) => setF({ ...f, gst: v === true })} /> Includes 10% GST
								</Label>
								<Button onClick={save}>Save</Button>
							</div>
						</FormGrid>
						{err && <p className="mt-3 text-sm text-destructive">{err}</p>}
					</CardContent>
				</Card>
			)}
			<Card>
				<CardContent>
					{rows.length ? (
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Ref</TableHead>
									<TableHead>{inv ? "Customer" : "Supplier"}</TableHead>
									<TableHead>Description</TableHead>
									<TableHead>Date</TableHead>
									<TableHead>Due</TableHead>
									<TableHead>Status</TableHead>
									<TableHead className="text-right">GST</TableHead>
									<TableHead className="text-right">Total</TableHead>
									<TableHead />
								</TableRow>
							</TableHeader>
							<TableBody>
								{rows.map((t) => {
									const s = status(t);
									return (
										<TableRow key={t.id}>
											<TableCell>{t.ref}</TableCell>
											<TableCell>{t.party}</TableCell>
											<TableCell>{t.desc}</TableCell>
											<TableCell>{t.date}</TableCell>
											<TableCell>{t.due}</TableCell>
											<TableCell>
												<Badge variant={s === "Paid" ? "success" : s === "Overdue" ? "destructive" : "warning"}>
													{s}
												</Badge>
											</TableCell>
											<TableCell className="text-right">{fmt(gst(t))}</TableCell>
											<TableCell className="text-right">{fmt(t.amt)}</TableCell>
											<TableCell className="text-right">
												{inv && (
													<Link
														href={"/invoices/" + t.id}
														className={buttonVariants({ variant: "outline", size: "sm" })}
													>
														View
													</Link>
												)}{" "}
												{!t.paid && (
													<Button variant="outline" size="sm" onClick={() => A.pay(t.id)}>
														Mark paid
													</Button>
												)}{" "}
												<Button
													variant="ghost"
													size="sm"
													aria-label="Delete"
													onClick={() => confirm("Delete this entry?") && A.del(t.id)}
												>
													✕
												</Button>
											</TableCell>
										</TableRow>
									);
								})}
							</TableBody>
						</Table>
					) : (
						<Empty>Nothing here yet</Empty>
					)}
				</CardContent>
			</Card>
		</Page>
	);
}
export const Sales = () => <List type="inv" />;
export const Purchases = () => <List type="bill" />;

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
