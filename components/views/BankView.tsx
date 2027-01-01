"use client";

import type { Aside, BankLine } from "@/lib/types";

import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";

import { BankCard } from "@/components/bank/BankCard";
import { ImportDropzone } from "@/components/bank/ImportDropzone";
import { useDialog } from "@/components/DialogProvider";
import { SetAside } from "@/components/SetAside";
import { EmptyCard } from "@/components/util/EmptyCard";
import { FormGrid } from "@/components/util/FormGrid";
import { Page } from "@/components/util/Page";
import { StatCard } from "@/components/util/StatCard";
import { StatGrid } from "@/components/util/StatGrid";

import { fmt, gst, useLedger } from "@/lib/ledger";
import { statusStyles } from "@/lib/styles";
import { calcAside } from "@/lib/tax";
import { findTransactionMatches } from "@/lib/transaction-matching";

const BLine = ({ b, onPaid }: { b: BankLine; onPaid: (n: Aside) => void }) => {
	const { S, A, settings } = useLedger();
	const dialog = useDialog();

	const isIncome = b.amt > 0;

	const { matches, defaultId } = useMemo(() => findTransactionMatches(S.tx, b.amt, b.desc), [S.tx, b.amt, b.desc]);

	const [m, setM] = useState(defaultId);
	const [name, setName] = useState(b.desc);
	const [g, setG] = useState(true);

	const val = matches.some((x) => String(x.t.id) === m) ? m : defaultId;

	return (
		<Card>
			<CardContent className="space-y-3">
				<div className="flex justify-between gap-3 border-b py-1.5 font-semibold">
					<span>
						{b.date} · {b.desc}
					</span>
					<span className={isIncome ? statusStyles.pos : statusStyles.neg}>{fmt(b.amt)}</span>
				</div>
				<FormGrid>
					<Field className="gap-1.5">
						<Label>Match to {isIncome ? "an invoice" : "a bill"}</Label>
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
							const aside =
								isIncome && t ? calcAside(`${t.ref} · ${t.party}`, b.amt, gst(t) / t.amt, settings) : undefined;
							if (aside) onPaid(aside);
							A.reconcile(b.id, Number(val), aside);
						}}
					>
						Reconcile
					</Button>
				</FormGrid>
				<FormGrid>
					<Field className="gap-1.5">
						<Label>...or create {isIncome ? "a sale" : "an expense"}</Label>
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
						onClick={async () => {
							const ok = await dialog({
								title: "Delete bank line?",
								description: "Delete this bank line? Importing your statement again would bring it back.",
								confirmLabel: "Delete line",
								destructive: true,
							});

							if (ok) A.deleteBankLine(b.id);
						}}
					>
						Delete
					</Button>
				</FormGrid>
			</CardContent>
		</Card>
	);
};

export const BankView = () => {
	const { S, A } = useLedger();
	const dialog = useDialog();

	const [notice, setNotice] = useState<Aside | null>(null);

	const so = (a: BankLine, b: BankLine) => b.date.localeCompare(a.date);
	const open = S.bank.filter((b) => b.st === "open").sort(so);
	const done = S.bank.filter((b) => b.st !== "open").sort(so);

	return (
		<Page title="Bank reconciliation">
			<ImportDropzone />
			{notice && <SetAside notice={notice} onCloseAction={() => setNotice(null)} />}
			<StatGrid>
				<StatCard label="To reconcile" value={open.length} cls={open.length ? statusStyles.warn : statusStyles.pos} />
				<StatCard label="Reconciled" value={S.bank.filter((b) => b.st === "rec").length} />
			</StatGrid>
			{open.length > 0 && (
				<div className="flex justify-end">
					<Button
						variant="outline"
						size="sm"
						onClick={async () => {
							const ok = await dialog({
								title: `Delete all ${open.length} bank lines still to reconcile?`,
								description: "Importing your statement again would bring them back.",
								confirmLabel: "Delete all",
								destructive: true,
							});

							if (ok) A.clearBankLines("open");
						}}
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

					<CardContent className="space-y-3">
						<p className="text-xs text-muted-foreground">
							Made a mistake? Undo puts a line back in To reconcile. If the line created a purchase or sale, that is
							removed too. If it was matched to one, that goes back to unpaid.
						</p>

						{done.some((b) => b.st === "ign") && (
							<div className="flex justify-end">
								<Button
									variant="outline"
									size="sm"
									onClick={async () => {
										const ok = await dialog({
											title: `Delete all ${done.filter((b) => b.st === "ign").length} ignored bank lines?`,
											description: "Importing your statement again would bring them back.",
											confirmLabel: "Delete all",
											destructive: true,
										});
										if (ok) A.clearBankLines("ign");
									}}
								>
									Delete all ignored lines ({done.filter((b) => b.st === "ign").length})
								</Button>
							</div>
						)}

						{done.map((b) => {
							const t = S.tx.find((x) => x.id === b.txId);

							return (
								<BankCard
									key={b.id}
									b={b}
									transaction={t}
									onUndoAction={async () => {
										const n = t?.receipts?.length ?? 0;

										if (
											b.made &&
											t &&
											!(await dialog({
												title: `Undo and delete ${t.ref}?`,
												description: `${t.ref} (${t.party}) was created from this bank line. Undo will delete it${
													n ? `, along with its ${n} receipt file${n > 1 ? "s" : ""}` : ""
												}, and put the line back in To reconcile.`,
												confirmLabel: "Undo and delete",
												destructive: true,
											}))
										) {
											return;
										}

										A.undo(b.id);
									}}
									onDeleteAction={async () => {
										const ok = await dialog({
											title: "Delete this ignored bank line?",
											description: "Importing your statement again would bring it back.",
											confirmLabel: "Delete line",
											destructive: true,
										});
										if (ok) A.deleteBankLine(b.id);
									}}
								/>
							);
						})}
					</CardContent>
				</Card>
			)}
		</Page>
	);
};
