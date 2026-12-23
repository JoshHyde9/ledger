"use client";
import Link from "next/link";
import { type ChangeEvent, type ReactNode, useRef, useState } from "react";
import { ExportCard } from "@/components/ExportCard";
import { Field, FormGrid, Page } from "@/components/form-bits";
import { InvoiceForm } from "@/components/InvoiceForm";
import { SetAside } from "@/components/SetAside";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { parseBank } from "@/lib/bank";
import { fmt, gst, net, type PeriodKey, pad, periods, status, sum, today, useLedger } from "@/lib/ledger";
import { asideTotal, calcAside } from "@/lib/tax";
import type { Aside, BankLine, Tx, TxType } from "@/lib/types";
import { cn } from "@/lib/utils";
import { CategoryReport } from "./categories/CategoryReport";

const pos = "text-emerald-600 dark:text-emerald-400",
	neg = "text-destructive",
	warn = "text-amber-600 dark:text-amber-400";

const Grid = ({ children }: { children: ReactNode }) => (
	<div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3">{children}</div>
);
const Empty = ({ children }: { children: ReactNode }) => (
	<div className="p-4 text-center text-muted-foreground">{children}</div>
);
const Row = ({ a, b, bold, cls }: { a: ReactNode; b?: ReactNode; bold?: boolean; cls?: string }) => (
	<div className={cn("flex justify-between gap-3 border-b py-1.5 last:border-0", bold && "font-semibold")}>
		<span>{a}</span>
		<span className={cls}>{b}</span>
	</div>
);
const Stat = ({
	label,
	value,
	cls,
	sub,
	subCls,
}: {
	label: string;
	value: ReactNode;
	cls?: string;
	sub?: ReactNode;
	subCls?: string;
}) => (
	<Card className="gap-1 py-4">
		<CardContent>
			<div className="text-sm text-muted-foreground">{label}</div>
			<div className={cn("text-2xl font-semibold", cls)}>{value}</div>
			{sub && <div className={cn("text-sm text-muted-foreground", subCls)}>{sub}</div>}
		</CardContent>
	</Card>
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
				<Stat
					label="Owed to you"
					value={fmt(sum(owed, (t) => t.amt))}
					sub={od.length + " overdue"}
					subCls={od.length ? neg : ""}
				/>
				<Stat
					label="To move to tax account"
					value={fmt(toMove)}
					cls={toMove ? warn : pos}
					sub={
						<Link href="/transfers" className="text-primary hover:underline">
							View list
						</Link>
					}
				/>
				<Stat
					label="Bank lines to reconcile"
					value={open}
					cls={open ? warn : pos}
					sub={
						<Link href="/bank" className="text-primary hover:underline">
							Reconcile now
						</Link>
					}
				/>
				<Stat label="Bills to pay" value={fmt(sum(pay, (t) => t.amt))} sub={pay.length + " outstanding"} />
				<Stat label="Income this FY (ex GST)" value={fmt(sum(inv.filter(fy), net))} cls={pos} />
				<Stat label="Profit this FY" value={fmt(sum(inv.filter(fy), net) - sum(bil.filter(fy), net))} />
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
								cls={t.type === "inv" ? pos : neg}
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

/* ---------- Bank reconciliation ---------- */
function BLine({ b, onPaid }: { b: BankLine; onPaid: (n: Aside) => void }) {
	const { S, A, settings } = useLedger(),
		inc = b.amt > 0,
		type = inc ? "inv" : "bill",
		a = Math.abs(b.amt);
	const w = b.desc
		.toLowerCase()
		.split(/\W+/)
		.filter((x) => x.length > 2);
	const c = S.tx
		.filter((t) => t.type === type && !t.paid)
		.map((t) => ({
			t,
			s: (Math.abs(t.amt - a) < 0.005 ? 2 : 0) + (w.some((x) => t.party.toLowerCase().includes(x)) ? 1 : 0),
		}))
		.sort((x, y) => y.s - x.s || Math.abs(x.t.amt - a) - Math.abs(y.t.amt - a));
	const def = c.length && c[0].s >= 2 ? String(c[0].t.id) : "";
	const [m, setM] = useState(def),
		[name, setName] = useState(b.desc),
		[g, setG] = useState(true);
	const val = c.some((x) => String(x.t.id) === m) ? m : def;
	return (
		<Card>
			<CardContent className="space-y-3">
				<Row bold a={b.date + " · " + b.desc} b={fmt(b.amt)} cls={inc ? pos : neg} />
				<FormGrid>
					<Field l={"Match to " + (inc ? "an invoice" : "a bill")}>
						<NativeSelect value={val} onChange={(e) => setM(e.target.value)}>
							{!def && <option value="">Choose…</option>}
							{c.map((x) => (
								<option key={x.t.id} value={x.t.id}>
									{x.s >= 2 ? "★ " : ""}
									{x.t.ref} · {x.t.party} · {fmt(x.t.amt)}
								</option>
							))}
						</NativeSelect>
					</Field>
					<Button
						disabled={!val}
						onClick={() => {
							const t = c.find((x) => String(x.t.id) === val)?.t;
							const aside = inc && t ? calcAside(t.ref + " · " + t.party, b.amt, gst(t) / t.amt, settings) : undefined;
							if (aside) onPaid(aside);
							A.reconcile(b.id, Number(val), aside);
						}}
					>
						Reconcile
					</Button>
				</FormGrid>
				<FormGrid>
					<Field l={"…or create " + (inc ? "a sale" : "an expense")}>
						<Input value={name} onChange={(e) => setName(e.target.value)} />
					</Field>
					<div className="grid gap-2">
						<Label className="font-normal">
							<Checkbox checked={g} onCheckedChange={(v) => setG(v === true)} /> Includes GST
						</Label>
						<Button
							variant="outline"
							onClick={() => {
								const aside = inc ? calcAside(name.trim() || b.desc, b.amt, g ? 1 / 11 : 0, settings) : undefined;
								if (aside) onPaid(aside);
								A.create(b.id, name.trim(), g, aside);
							}}
						>
							Create &amp; reconcile
						</Button>
					</div>
					<Button variant="outline" onClick={() => A.ignore(b.id)}>
						Ignore (transfer etc.)
					</Button>
					<Button
						variant="ghost"
						onClick={() =>
							confirm("Delete this bank line? Importing your statement again would bring it back.") &&
							A.deleteBankLine(b.id)
						}
					>
						Delete
					</Button>
				</FormGrid>
			</CardContent>
		</Card>
	);
}

export function Bank() {
	const { S, A } = useLedger(),
		ref = useRef<HTMLInputElement>(null),
		[msg, setMsg] = useState(""),
		[notice, setNotice] = useState<Aside | null>(null);
	const so = (a: BankLine, b: BankLine) => b.date.localeCompare(a.date);
	const open = S.bank.filter((b) => b.st === "open").sort(so),
		done = S.bank.filter((b) => b.st !== "open").sort(so);
	const imp = () => {
		const file = ref.current?.files?.[0];
		if (!file) {
			setMsg("Choose a CSV file first.");
			return;
		}
		const r = new FileReader();
		r.onload = () => {
			const out = parseBank(String(r.result), S.bank);
			if (out.error) {
				setMsg(out.error);
				return;
			}
			A.addBank(out.lines);
			setMsg(out.lines.length + " lines imported" + (out.dup ? ", " + out.dup + " duplicates skipped" : "") + ".");
		};
		r.readAsText(file);
	};
	return (
		<Page title="Bank reconciliation">
			<Card>
				<CardHeader>
					<CardTitle>Import a bank statement</CardTitle>
				</CardHeader>
				<CardContent className="space-y-3">
					<div className="flex flex-wrap items-center gap-2">
						<Input type="file" ref={ref} accept=".csv,text/csv" className="max-w-xs" />
						<Button onClick={imp}>Import CSV</Button>
						<Button
							variant="outline"
							onClick={() => {
								A.sampleBank();
								setMsg("Added sample lines.");
							}}
						>
							Try sample lines
						</Button>
					</div>
					<p className="text-sm text-muted-foreground">
						Download a CSV from your online banking. Supported: a header row (Date, Description, Amount, or Debit/Credit
						columns) or the headerless Date, Amount, Description layout. Dates are read as day/month/year.
					</p>
					{msg && <p className="text-sm font-semibold">{msg}</p>}
				</CardContent>
			</Card>
			{notice && <SetAside n={notice} onClose={() => setNotice(null)} />}
			<Grid>
				<Stat label="To reconcile" value={open.length} cls={open.length ? warn : pos} />
				<Stat label="Reconciled" value={S.bank.filter((b) => b.st === "rec").length} />
			</Grid>
			{open.length > 0 && (
				<div className="flex justify-end">
					<Button
						variant="outline"
						size="sm"
						onClick={() =>
							confirm(
								`Delete all ${open.length} bank lines still to reconcile? Importing your statement again would bring them back.`,
							) && A.clearBankLines("open")
						}
					>
						Delete all {open.length} lines to reconcile
					</Button>
				</div>
			)}
			{open.map((b) => (
				<BLine key={b.id} b={b} onPaid={setNotice} />
			))}
			{!open.length && S.bank.length > 0 && (
				<Card>
					<CardContent>
						<Empty>All caught up 🎉</Empty>
					</CardContent>
				</Card>
			)}
			{done.length > 0 && (
				<Card>
					<CardHeader>
						<CardTitle>Done</CardTitle>
					</CardHeader>
					<CardContent>
						<p className="pb-2 text-xs text-muted-foreground">
							Made a mistake? Undo puts a line back in To reconcile. If the line created a purchase or sale, that is
							removed too. If it was matched to one, that goes back to unpaid.
						</p>
						{done.some((b) => b.st === "ign") && (
							<div className="pb-2">
								<Button
									variant="outline"
									size="sm"
									onClick={() =>
										confirm(
											`Delete all ${done.filter((b) => b.st === "ign").length} ignored bank lines? Importing your statement again would bring them back.`,
										) && A.clearBankLines("ign")
									}
								>
									Delete all ignored lines ({done.filter((b) => b.st === "ign").length})
								</Button>
							</div>
						)}
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Date</TableHead>
									<TableHead>Description</TableHead>
									<TableHead className="text-right">Amount</TableHead>
									<TableHead>Result</TableHead>
									<TableHead />
								</TableRow>
							</TableHeader>
							<TableBody>
								{done.map((b) => {
									const t = S.tx.find((x) => x.id === b.txId);
									return (
										<TableRow key={b.id}>
											<TableCell>{b.date}</TableCell>
											<TableCell>{b.desc}</TableCell>
											<TableCell className="text-right">{fmt(b.amt)}</TableCell>
											<TableCell>
												{b.st === "rec"
													? "Reconciled" + (t ? (b.made ? " · created " : " · matched to ") + t.ref : "")
													: "Ignored"}
											</TableCell>
											<TableCell className="text-right">
												<Button
													variant="outline"
													size="sm"
													onClick={() => {
														const n = t?.receipts?.length ?? 0;
														if (
															b.made &&
															t &&
															!confirm(
																`Undo will delete ${t.ref} (${t.party}), which was created from this bank line${n ? `, along with its ${n} receipt file${n > 1 ? "s" : ""}` : ""}, and put the line back in To reconcile. Continue?`,
															)
														)
															return;
														A.undo(b.id);
													}}
												>
													Undo
												</Button>{" "}
												{b.st === "ign" && (
													<Button
														variant="ghost"
														size="sm"
														aria-label="Delete line"
														onClick={() =>
															confirm(
																"Delete this ignored bank line? Importing your statement again would bring it back.",
															) && A.deleteBankLine(b.id)
														}
													>
														✕
													</Button>
												)}
											</TableCell>
										</TableRow>
									);
								})}
							</TableBody>
						</Table>
					</CardContent>
				</Card>
			)}
		</Page>
	);
}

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
					<Row bold a="Total income" b={fmt(I)} cls={pos} />
					<Row bold a="Expenses" />
					<Rows a={bil} />
					<Row bold a="Total expenses" b={fmt(E)} cls={neg} />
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
