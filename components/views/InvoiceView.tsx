"use client";

import type { Line } from "@/lib/types";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect } from "react";

import { Button, buttonVariants } from "@/components/ui/button";

import { fmt, lineGst, lineNet, net, sum, useLedger, validAbn } from "@/lib/ledger";

const dmy = (s?: string) => (s ? s.split("-").reverse().join("/") : "");

const th = "py-2 text-right font-medium";

export const InvoiceView = () => {
	const { id } = useParams<{ id: string }>();
	const { S, settings: b } = useLedger();
	const t = S.tx.find((x) => String(x.id) === id && x.type === "inv");

	// The tab title becomes the default PDF file name, so use the invoice number and customer
	useEffect(() => {
		if (!t) return;
		const prev = document.title;
		document.title = `${t.ref} - ${t.party}`;
		return () => {
			document.title = prev;
		};
	}, [t?.ref, t?.party]);

	if (!t)
		return (
			<p className="p-6 text-center text-muted-foreground">
				Invoice not found.{" "}
				<Link href="/sales" className="text-primary hover:underline">
					Back to sales
				</Link>
			</p>
		);

	// Older invoices (and ones created from bank lines) have no line items, so show a single line
	const lines: Line[] = t.lines ?? [{ desc: t.desc || "Services", qty: 1, price: net(t), gst: t.gst }];

	const subtotal = sum(lines, lineNet);
	const gst = sum(lines, lineGst);
	const showGst = gst > 0;
	const isTax = showGst;
	const customer = t.customer ?? {};

	const issues = [!b.name && "your business name", isTax && !validAbn(b.abn) && "a valid ABN"].filter(Boolean);

	return (
		<div className="space-y-4">
			{/* Actions */}
			<div className="flex flex-wrap items-center gap-2 print:hidden">
				<Link href="/sales" className={buttonVariants({ variant: "outline" })}>
					← Back
				</Link>
				<Button onClick={() => window.print()}>Print / Save as PDF</Button>
				<Link
					href={`/api/invoices/${t.id}/pdf`}
					target="_blank"
					rel="noreferrer"
					className={buttonVariants({ variant: "outline" })}
				>
					Download PDF
				</Link>
			</div>

			{/* Validation Warnings */}
			{issues.length > 0 && (
				<div className="rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-300 print:hidden">
					This invoice is missing {issues.join(" and ")}.{" "}
					<Link href="/settings" className="underline">
						Add it in Settings
					</Link>{" "}
					before sending.
				</div>
			)}

			{/* Invoice */}
			<div className="mx-auto max-w-3xl rounded-xl border bg-white p-8 text-slate-900 shadow-sm print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none">
				{/* Header */}
				<div className="grid grid-cols-2 items-start gap-3 sm:gap-6">
					{/* Invoice Title  */}
					<div className="min-w-0 space-y-2">
						<h2 className="text-xl font-bold tracking-tight sm:text-3xl">{isTax ? "Tax invoice" : "Invoice"}</h2>
						{t.paid && (
							<span className="inline-block rounded border-2 border-emerald-600 px-2 py-0.5 text-sm font-bold text-emerald-700">
								PAID {dmy(t.paidDate)}
							</span>
						)}
					</div>

					{/* Your business details */}
					<div className="min-w-0 text-right text-xs leading-relaxed sm:text-sm">
						<div className="text-sm font-semibold sm:text-base">{b.name || "Your business name"}</div>

						{b.abn && <div>ABN {b.abn}</div>}
						{b.address && <div className="whitespace-pre-line">{b.address}</div>}
						{b.email && <div className="wrap-break-word">{b.email}</div>}
						{b.phone && <div>{b.phone}</div>}
					</div>
				</div>

				{/* Customer and invoice details */}
				<div className="mt-8 grid grid-cols-2 items-start gap-3 sm:gap-6">
					{/* Bill To */}
					<div className="min-w-0 wrap-break-words text-sm">
						<div className="mb-1 text-xs uppercase text-slate-500">Bill to</div>

						{customer.business && <div className="font-semibold">{customer.business}</div>}

						{customer.business ? (
							t.party !== customer.business && <div>{t.party}</div>
						) : (
							<div className="font-semibold">{t.party}</div>
						)}

						{customer.abn && <div>ABN {customer.abn}</div>}

						{customer.address && <div className="whitespace-pre-line">{customer.address}</div>}

						{customer.email && <div className="break-all">{customer.email}</div>}
					</div>

					{/* Invoice Details */}
					<div className="min-w-0 wrap-break-words text-right text-sm">
						<div>
							<span className="text-slate-500">Invoice no.</span> {t.ref}
						</div>

						<div>
							<span className="text-slate-500">Issue date</span> {dmy(t.date)}
						</div>

						<div>
							<span className="text-slate-500">Due date</span> {dmy(t.due)}
						</div>
					</div>
				</div>

				{/* Invoice Items */}
				<div className="mt-8 overflow-x-auto">
					<table className="w-full text-sm">
						<thead>
							<tr className="border-b-2 border-slate-300 text-slate-500">
								<th className="py-2 text-left font-medium">Description</th>
								<th className={th}>Qty</th>
								<th className={th}>Unit price{showGst ? " (ex GST)" : ""}</th>
								{showGst && <th className={th}>GST</th>}
								<th className={th}>Amount{showGst ? " (ex GST)" : ""}</th>
							</tr>
						</thead>

						<tbody>
							{lines.map((line, i) => (
								<tr key={i} className="border-b border-slate-200">
									<td className="py-2 pr-2">{line.desc}</td>
									<td className="py-2 text-right">{line.qty}</td>
									<td className="py-2 text-right whitespace-nowrap">{fmt(line.price)}</td>
									{showGst && (
										<td className="py-2 text-right whitespace-nowrap">{line.gst ? fmt(lineGst(line)) : "GST-free"}</td>
									)}
									<td className="py-2 text-right whitespace-nowrap">{fmt(lineNet(line))}</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>

				{/* Totals */}
				<div className="mt-4 ml-auto w-full max-w-64 space-y-1 text-sm">
					{showGst && (
						<>
							<div className="flex justify-between">
								<span>Subtotal</span>
								<span>{fmt(subtotal)}</span>
							</div>

							<div className="flex justify-between">
								<span>GST</span>
								<span>{fmt(gst)}</span>
							</div>
						</>
					)}

					<div className="flex justify-between border-t-2 border-slate-300 pt-1 text-base font-bold">
						<span>Total AUD</span>
						<span>{fmt(t.amt)}</span>
					</div>

					{showGst && <div className="text-right text-xs text-slate-500">Total includes GST of {fmt(gst)}</div>}
				</div>

				{/* Payment details */}
				{b.bank && (
					<div className="mt-8 text-sm">
						<div className="font-semibold">Payment details</div>
						<div className="whitespace-pre-line">{b.bank}</div>
					</div>
				)}

				{/* Additional notes */}
				{b.notes && <div className="mt-4 whitespace-pre-line text-sm text-slate-600">{b.notes}</div>}
			</div>
		</div>
	);
};
