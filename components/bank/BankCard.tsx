"use client";

import type { BankLine, Tx } from "@/lib/types";

import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

import { fmt } from "@/lib/ledger";

type BankCardProps = {
	b: BankLine;
	transaction?: Tx;
	onUndoAction: () => void;
	onDeleteAction: () => void;
};

export const BankCard = ({ b, transaction, onUndoAction, onDeleteAction }: BankCardProps) => {
	const isIncome = b.amt > 0;
	const isIgnored = b.st === "ign";

	const result = isIgnored ? "Ignored" : b.made ? "Created" : "Matched";

	return (
		<Card className="overflow-hidden py-0">
			<CardContent className="p-0">
				{/* Bank statement */}
				<div className="flex items-center gap-3 p-3 sm:p-4">
					<div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted">
						{isIgnored ? (
							<ArrowLeftRight className="size-5 text-muted-foreground" />
						) : isIncome ? (
							<ArrowDownLeft className="size-5 text-emerald-600 dark:text-emerald-400" />
						) : (
							<ArrowUpRight className="size-5 text-destructive" />
						)}
					</div>

					<div className="min-w-0 flex-1 space-y-1">
						<p className="truncate text-sm font-medium sm:text-base">{b.desc}</p>
						<p className="text-xs text-muted-foreground">
							Bank statement <span className="mx-1">·</span> {b.date}
						</p>
					</div>

					<p
						className={`shrink-0 text-sm font-semibold tabular-nums sm:text-base ${
							isIncome ? "text-emerald-600 dark:text-emerald-400" : "text-destructive"
						}`}
					>
						{fmt(b.amt)}
					</p>
				</div>

				{/* Ledger record */}
				<div className="flex items-center gap-3 border-t bg-muted/40 px-3 py-3 sm:px-4">
					<div className="min-w-0 flex-1">
						<div className="mb-1.5 flex items-center gap-2">
							<span
								className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${
									isIgnored
										? "bg-muted text-muted-foreground"
										: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
								}`}
							>
								{result}
							</span>

							<span className="text-[11px] text-muted-foreground">
								{isIgnored ? "Bank line excluded" : "Ledger record"}
							</span>
						</div>

						{transaction ? (
							<div className="flex min-w-0 flex-wrap items-center gap-x-1.5 text-xs">
								<span className="font-medium">{transaction.ref}</span>
								<span className="text-muted-foreground">·</span>
								<span className="truncate text-muted-foreground">{transaction.party}</span>
							</div>
						) : (
							<p className="text-xs text-muted-foreground">
								{isIgnored ? "Excluded from reconciliation" : "Transaction no longer exists"}
							</p>
						)}
					</div>

					<div className="flex shrink-0 gap-1">
						<Button variant="outline" size="sm" className="h-8 px-2 text-xs" onClick={onUndoAction}>
							Undo
						</Button>

						{isIgnored && (
							<Button variant="ghost" size="sm" className="h-8 px-2 text-xs" onClick={onDeleteAction}>
								Delete
							</Button>
						)}
					</div>
				</div>
			</CardContent>
		</Card>
	);
};
