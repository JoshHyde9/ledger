"use client";

import { useMemo, useRef, useState } from "react";

import { Field, FormGrid, Grid, Page, Row } from "@/components/form-bits";
import { SetAside } from "@/components/SetAside";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyCard } from "@/components/util/EmptyCard";
import { StatCard } from "@/components/util/StatCard";

import { parseBank } from "@/lib/bank";
import { fmt, gst, useLedger } from "@/lib/ledger";
import { statusStyles } from "@/lib/styles";
import { calcAside } from "@/lib/tax";
import { findTransactionMatches } from "@/lib/transaction-matching";
import type { Aside, BankLine } from "@/lib/types";

const BLine = ({ b, onPaid }: { b: BankLine; onPaid: (n: Aside) => void }) => {
  const { S, A, settings } = useLedger();

  const isIncome = b.amt > 0;

  const { matches, defaultId } = useMemo(
	() => findTransactionMatches(S.tx, b.amt, b.desc),
	[S.tx, b.amt, b.desc],
  );

  const [m, setM] = useState(defaultId);
  const [name, setName] = useState(b.desc);
  const [g, setG] = useState(true);

  const val = matches.some((x) => String(x.t.id) === m) ? m : defaultId;

	return (
		<Card>
			<CardContent className="space-y-3">
				<Row bold a={b.date + " · " + b.desc} b={fmt(b.amt)} cls={isIncome ? statusStyles.pos : statusStyles.neg} />
				<FormGrid>
					<Field l={"Match to " + (isIncome ? "an invoice" : "a bill")}>
						<NativeSelect value={val} onChange={(e) => setM(e.target.value)}>
							{!defaultId && <option value="">Choose…</option>}
							{matches.map((x) => (
								<option key={x.t.id} value={x.t.id}>
									{x.score >= 2 ? "★ " : ""}
									{x.t.ref} · {x.t.party} · {fmt(x.t.amt)}
								</option>
							))}
						</NativeSelect>
					</Field>
					<Button
						disabled={!val}
						onClick={() => {
							const t = matches.find((x) => String(x.t.id) === val)?.t;
							const aside = isIncome && t ? calcAside(t.ref + " · " + t.party, b.amt, gst(t) / t.amt, settings) : undefined;
							if (aside) onPaid(aside);
							A.reconcile(b.id, Number(val), aside);
						}}
					>
						Reconcile
					</Button>
				</FormGrid>
				<FormGrid>
					<Field l={"…or create " + (isIncome ? "a sale" : "an expense")}>
						<Input value={name} onChange={(e) => setName(e.target.value)} />
					</Field>
					<div className="grid gap-2">
						<Label className="font-normal">
							<Checkbox checked={g} onCheckedChange={(v) => setG(v === true)} /> Includes GST
						</Label>
						<Button
							variant="outline"
							onClick={() => {
								const aside = isIncome ? calcAside(name.trim() || b.desc, b.amt, g ? 1 / 11 : 0, settings) : undefined;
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
};

export const BankView = () => {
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
				<StatCard label="To reconcile" value={open.length} cls={open.length ? statusStyles.warn : statusStyles.pos} />
				<StatCard label="Reconciled" value={S.bank.filter((b) => b.st === "rec").length} />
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
						<EmptyCard>All caught up 🎉</EmptyCard>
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
};
