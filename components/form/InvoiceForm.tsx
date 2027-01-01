"use client";

import type { Tx } from "@/lib/types";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

import { CustomerDetails } from "@/components/form/invoice/CustomerDetails";
import { InvoiceTotals } from "@/components/form/invoice/InvoiceTotals";
import { InvoiceTypeSelector } from "@/components/form/invoice/InvoiceTypeSelector";
import { LineItems } from "@/components/form/invoice/LineItems";
import { SettingsWarning } from "@/components/form/invoice/SettingsWarning";
import { useInvoiceForm } from "@/components/form/invoice/useInvoiceForm";

// Pass `editing` to change an unpaid invoice instead of creating a new one
// Pass `copyOf` to grab pre-existing invoice data
export function InvoiceForm({
	editing,
	copyOf,
	onDoneAction,
}: {
	editing?: Tx;
	copyOf?: Tx;
	onDoneAction?: () => void;
} = {}) {
	const form = useInvoiceForm(editing, onDoneAction, copyOf);

	return (
		<Card>
			<CardHeader>
				<CardTitle>
					{editing ? `Edit ${editing.ref}` : `New ${form.isTaxInvoice ? "tax invoice" : "invoice"}`}
				</CardTitle>
				<CardDescription>
					{editing
						? `Edit ${editing.ref}'s information.`
						: copyOf
							? `Copied from ${copyOf.ref}. Check the details, then save.`
							: "Enter your business and customer information."}
				</CardDescription>
			</CardHeader>
			<CardContent className="space-y-4">
				<InvoiceTypeSelector kind={form.kind} canChargeGst={form.canChargeGst} onSelectAction={form.selectKind} />
				<SettingsWarning isTaxInvoice={form.isTaxInvoice} settings={form.settings} />

				<Separator />

				<div className="space-y-6 md:p-5">
					<CustomerDetails
						draft={form.draft}
						customerNames={form.customerNames}
						businessNames={form.businessNames}
						onChangeAction={form.updateDraft}
						onSelectCustomerAction={form.selectCustomer}
					/>
					<Separator />
					<LineItems
						items={form.draft.lineItems}
						isTaxInvoice={form.isTaxInvoice}
						onAddAction={form.addLineItem}
						onUpdateAction={form.updateLineItem}
						onRemoveAction={form.removeLineItem}
					/>
					<Separator />
					<InvoiceTotals subtotal={form.subtotal} gstTotal={form.gstTotal} />
				</div>

				<Separator />

				<div className="flex items-center justify-end gap-3 p-4">
					<div className="flex gap-2">
						<Button type="button" variant="outline" onClick={form.cancel}>
							Cancel
						</Button>
						<Button type="button" onClick={form.save}>
							{editing ? "Save changes" : "Save invoice"}
						</Button>
					</div>
				</div>

				<div className="text-center">{form.error && <p className="text-sm text-destructive">{form.error}</p>}</div>
			</CardContent>
		</Card>
	);
}
