"use client";

import type { Tx } from "@/lib/types";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

import { useDialog } from "@/components/DialogProvider";
import { InvoiceForm } from "@/components/form/InvoiceForm";
import { SendInvoiceForm } from "@/components/form/SendInvoiceForm";
import { SalesCard } from "@/components/sales/SalesCard";
import { Page } from "@/components/util/Page";

import { status, useLedger } from "@/lib/ledger";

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
	const { S, A } = useLedger();
	const dialog = useDialog();

	const [f, setF] = useState<Filter>("all"),
		[editing, setEditing] = useState<Tx | null>(null),
		[sending, setSending] = useState<Tx | null>(null);
	const [copying, setCopying] = useState<Tx | null>(null);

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
			<InvoiceForm
				key={editing ? `edit-${editing.id}` : copying ? `copy-${copying.id}` : "new"}
				editing={editing ?? undefined}
				copyOf={copying ?? undefined}
				onDoneAction={() => {
					setEditing(null);
					setCopying(null);
				}}
			/>

			<fieldset className="flex flex-wrap gap-2" aria-label="Filter sales">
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
			</fieldset>

			{rows.length ? (
				rows.map((t) => (
					<SalesCard
						key={t.id}
						invoice={t}
						status={status(t)}
						lastSent={lastSent(t)}
						onEmailAction={(invoice) => {
							setSending(invoice);
							window.scrollTo({ top: 0, behavior: "smooth" });
						}}
						onDuplicateAction={(invoice) => {
							setEditing(null);
							setCopying(invoice);
							window.scrollTo({ top: 0, behavior: "smooth" });
						}}
						onEditAction={async (invoice) => {
							const sent = lastSent(invoice);

							if (
								sent &&
								(await dialog({
									title: "Edit an emailed invoice?",
									description: `This invoice was emailed on ${sent}. Your customer still has the old version, so you will need to send the updated one. Edit anyway?`,
									confirmLabel: "Edit anyway",
								}))
							)
								return;

							setEditing(invoice);
							window.scrollTo({ top: 0, behavior: "smooth" });
						}}
						onPayAction={(invoice) => A.pay(invoice.id)}
						onDeleteAction={async (invoice) => {
							const ok = await dialog({
								title: "Delete this invoice?",
								description: S.bank.some((b) => b.txId === invoice.id)
									? "Delete this invoice? It is matched to a bank line, which will go back to “To reconcile”. To fix a wrong match without deleting anything, use Undo on the Bank tab instead."
									: "Delete this entry?",
								confirmLabel: "Delete invoice",
								destructive: true,
							});

							if (ok) A.del(invoice.id);
						}}
					/>
				))
			) : (
				<Card>
					<CardContent className="p-8 text-center text-sm text-muted-foreground">
						{all.length
							? "No purchases match this filter."
							: "No purchases yet. Add one above, then attach its receipt."}
					</CardContent>
				</Card>
			)}
		</Page>
	);
}
