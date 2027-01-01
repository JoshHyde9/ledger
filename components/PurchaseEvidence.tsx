"use client";

import type { BankLine, Tx } from "@/lib/types";

import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect } from "react";

import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";

import { fmt, gst, useLedger } from "@/lib/ledger";

const dmy = (s?: string) => (s ? s.split("-").reverse().join("/") : "");
const isImage = (name: string) => /\.(jpe?g|png|webp)$/i.test(name); // HEIC and PDF can't be shown inline by every browser, so those get a link
const kb = (n: number) =>
  n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`;

const Row = ({ k, children }: { k: string; children: React.ReactNode }) => (
	<div className="flex justify-between gap-4 border-b border-slate-200 py-1.5 text-sm last:border-0">
		<span className="text-slate-500">{k}</span>
		<span className="text-right">{children}</span>
	</div>
);
const H = ({ children }: { children: React.ReactNode }) => (
	<h3 className="mt-6 mb-1 text-xs font-semibold tracking-wide text-slate-500 uppercase">{children}</h3>
);

// One page showing the two things you need to support a claim: the receipt and the matching bank statement line.
// Print it (or save it as a PDF) to hand to your accountant.
export function EvidenceSheet({
	tx,
	line,
	business,
	today,
}: {
	tx: Tx;
	line?: BankLine;
	business: { name: string; abn: string };
	today: string;
}) {
	const receipts = tx.receipts ?? [];
	return (
		<div className="mx-auto max-w-3xl rounded-xl border bg-white p-8 text-slate-900 shadow-sm print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none">
			<div className="flex flex-wrap items-start justify-between gap-4">
				<div>
					<h2 className="text-2xl font-bold tracking-tight">Purchase evidence</h2>
					<p className="text-sm text-slate-500">
						{tx.ref} · {tx.party}
					</p>
				</div>
				<div className="text-right text-sm">
					{business.name && <div className="font-semibold">{business.name}</div>}
					{business.abn && <div>ABN {business.abn}</div>}
				</div>
			</div>

			<H>The purchase</H>
			<Row k="Supplier">{tx.party}</Row>
			{tx.desc && <Row k="Description">{tx.desc}</Row>}
			<Row k="Date">{dmy(tx.date)}</Row>
			<Row k="Total">{fmt(tx.amt)}</Row>
			<Row k="GST included">{tx.gst ? fmt(gst(tx)) : "None"}</Row>

			<H>Bank statement</H>
			{line ? (
				<>
					<Row k="Date on statement">{dmy(line.date)}</Row>
					<Row k="Description on statement">{line.desc}</Row>
					<Row k="Amount">
						{fmt(Math.abs(line.amt))} {line.amt < 0 ? "out" : "in"}
					</Row>
					<Row k="Reconciled">
						{line.made
							? "This purchase was created from this statement line"
							: "This statement line was matched to this purchase"}
					</Row>
				</>
			) : (
				<p className="rounded-md border border-amber-500/40 bg-amber-50 p-3 text-sm text-amber-900">
					No bank statement line is matched to this purchase yet.{" "}
					<Link href="/bank" className="underline print:hidden">
						Import your statement and reconcile it on the Bank tab.
					</Link>
				</p>
			)}

			<H>Receipt or tax invoice</H>
			{receipts.length ? (
				receipts.map((r) => (
					<div key={r.id} className="mb-3 break-inside-avoid">
						<div className="flex justify-between gap-3 text-sm">
							<span className="font-medium">{r.name}</span>
							<span className="text-slate-500">{kb(r.size)}</span>
						</div>
						{isImage(r.name) ? (
							<Image
								src={`/api/receipts/${r.id}`}
								alt={`Receipt ${r.name}`}
								className="mt-2 max-h-150 max-w-full rounded border border-slate-200 object-contain"
							/>
						) : (
							<a
								href={`/api/receipts/${r.id}`}
								target="_blank"
								rel="noreferrer"
								className="text-sm text-blue-700 underline print:hidden"
							>
								Open the file
							</a>
						)}
					</div>
				))
			) : (
				<p className="rounded-md border border-amber-500/40 bg-amber-50 p-3 text-sm text-amber-900">
					No receipt or tax invoice has been attached yet.{" "}
					<Link href="/purchases" className="underline print:hidden">
						Add one on the Purchases page.
					</Link>
				</p>
			)}

			<p className="mt-8 border-t border-slate-200 pt-3 text-xs text-slate-500">
				Prepared from your Ledger records on {today}. Keep business records for at least 5 years.
			</p>
		</div>
	);
}

export function PurchaseEvidence() {
	const { id } = useParams<{ id: string }>();
	const { S, settings } = useLedger();
	const tx = S.tx.find((x) => String(x.id) === id && x.type === "bill");

	useEffect(() => {
		// becomes the default PDF file name when you print to PDF
		if (!tx) return;
		const prev = document.title;
		document.title = `${tx.ref} evidence - ${tx.party}`;
		return () => {
			document.title = prev;
		};
	}, [tx?.ref, tx?.party]);

	if (!tx)
		return (
			<p className="p-6 text-center text-muted-foreground">
				Purchase not found.{" "}
				<Link href="/purchases" className="text-primary hover:underline">
					Back to purchases
				</Link>
			</p>
		);

	const line = S.bank.find((b) => b.txId === tx.id && b.st === "rec");
	const ready = !!tx.receipts?.length && !!line;

	return (
		<div className="space-y-4">
			<div className="flex flex-wrap items-center gap-2 print:hidden">
				<Link href="/purchases" className={buttonVariants({ variant: "outline" })}>
					← Back
				</Link>
				<Button onClick={() => window.print()}>Print / Save as PDF</Button>
				{ready ? (
					<Badge variant="success">Claim-ready</Badge>
				) : (
					<Badge variant="warning">
						Needs {[!tx.receipts?.length && "a receipt", !line && "a bank match"].filter(Boolean).join(" and ")}
					</Badge>
				)}
			</div>
			<EvidenceSheet
				tx={tx}
				line={line}
				business={{ name: settings.name, abn: settings.abn }}
				today={new Date().toLocaleDateString("en-AU")}
			/>
		</div>
	);
}
