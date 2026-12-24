"use client";
import Link from "next/link";
import { useState } from "react";

import { InvoiceForm } from "@/components/form/InvoiceForm";
import { SendInvoiceForm } from "@/components/form/SendInvoiceForm";
import { Page } from "@/components/form-bits";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

import { fmt, gst, status, useLedger } from "@/lib/ledger";
import type { Tx } from "@/lib/types";

type Filter = "all" | "tax" | "std";
// Date of the last successful email as dd/mm/yyyy (empty if it has never been emailed)
const lastSent = (t: Tx) => {
	const e = t.emails?.filter((x) => x.ok).at(-1);
	return e ? new Date(e.sentAt).toLocaleDateString("en-AU") : "";
};
const tabs: [Filter, string][] = [
	["all", "All"],
	["tax", "Tax invoices"],
	["std", "Invoices"],
];

// A sale with GST is a tax invoice; a sale without GST is a standard invoice
export function SalesView() {
	const { S, A } = useLedger(),
		[f, setF] = useState<Filter>("all"),
		[editing, setEditing] = useState<Tx | null>(null),
		[sending, setSending] = useState<Tx | null>(null);
	const all = S.tx.filter((t) => t.type === "inv");
	const pick = (k: Filter) => all.filter((t) => k === "all" || (k === "tax") === t.gst);
	const rows = pick(f).sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
	return (
		<Page title="Sales">
			{sending && (
				<SendInvoiceForm
					key={sending.id}
					tx={S.tx.find((x) => x.id === sending.id) ?? sending}
					onCloseAction={() => setSending(null)}
				/>
			)}
			<InvoiceForm key={editing?.id ?? "new"} editing={editing ?? undefined} onDoneAction={() => setEditing(null)} />
			<div className="flex flex-wrap gap-2" role="group" aria-label="Filter sales">
				{tabs.map(([k, l]) => (
					<Button
						key={k}
						size="sm"
						variant={f === k ? "default" : "outline"}
						aria-pressed={f === k}
						onClick={() => setF(k)}
					>
						{l} ({pick(k).length})
					</Button>
				))}
			</div>
			<Card>
				<CardContent>
					{rows.length ? (
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Ref</TableHead>
									<TableHead>Type</TableHead>
									<TableHead>Customer</TableHead>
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
											<TableCell>
												<Badge variant={t.gst ? "default" : "secondary"}>{t.gst ? "Tax invoice" : "Invoice"}</Badge>
											</TableCell>
											<TableCell>
												{t.customer?.business ? (
													<>
														<div>{t.customer.business}</div>
														{t.party !== t.customer.business && (
															<div className="text-xs text-muted-foreground">{t.party}</div>
														)}
													</>
												) : (
													t.party
												)}
											</TableCell>
											<TableCell>{t.desc}</TableCell>
											<TableCell>{t.date}</TableCell>
											<TableCell>{t.due}</TableCell>
											<TableCell>
												<Badge variant={s === "Paid" ? "success" : s === "Overdue" ? "destructive" : "warning"}>
													{s}
												</Badge>
												{lastSent(t) && <div className="mt-1 text-xs text-muted-foreground">Emailed {lastSent(t)}</div>}
											</TableCell>
											<TableCell className="text-right">{t.gst ? fmt(gst(t)) : "—"}</TableCell>
											<TableCell className="text-right">{fmt(t.amt)}</TableCell>
											<TableCell className="text-right">
												<Link href={"/invoices/" + t.id} className={buttonVariants({ variant: "outline", size: "sm" })}>
													View
												</Link>{" "}
												<Button
													variant="outline"
													size="sm"
													onClick={() => {
														setSending(t);
														window.scrollTo({ top: 0, behavior: "smooth" });
													}}
												>
													Email
												</Button>{" "}
												{!t.paid && (
													<Button
														variant="outline"
														size="sm"
														onClick={() => {
															if (
																lastSent(t) &&
																!confirm(
																	"This invoice was emailed on " +
																		lastSent(t) +
																		". Your customer still has the old version, so you will need to send the updated one. Edit anyway?",
																)
															)
																return;
															setEditing(t);
															window.scrollTo({ top: 0, behavior: "smooth" });
														}}
													>
														Edit
													</Button>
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
													onClick={() =>
														confirm(
															S.bank.some((b) => b.txId === t.id)
																? "Delete this invoice? It is matched to a bank line, which will go back to “To reconcile”. To fix a wrong match without deleting anything, use Undo on the Bank tab instead."
																: "Delete this entry?",
														) && A.del(t.id)
													}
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
						<p className="p-4 text-center text-muted-foreground">
							{all.length ? "No sales match this filter." : "No sales yet. Create your first invoice above."}
						</p>
					)}
				</CardContent>
			</Card>
		</Page>
	);
}
