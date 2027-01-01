import type { CustomerLookupField } from "./customers";
import type { InvoiceDraft } from "./invoice-form";

import { FileText } from "lucide-react";

import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { FormDatePicker } from "@/components/form/FormDatePicker";

interface Props {
	draft: InvoiceDraft;
	customerNames: string[];
	businessNames: string[];
	onChangeAction: (changes: Partial<InvoiceDraft>) => void;
	onSelectCustomerAction: (field: CustomerLookupField, value: string) => void;
}

export function CustomerDetails(props: Props) {
	const { draft, customerNames, businessNames, onChangeAction, onSelectCustomerAction } = props;

	return (
		<section className="space-y-4">
			<div className="flex items-center gap-2">
				<FileText className="size-4 text-muted-foreground" />
				<h3 className="font-semibold">Invoice Details</h3>
			</div>

			<Field className="gap-1.5">
				<Label>Customer name</Label>
				<Input
					list="customers"
					placeholder="Customer name"
					value={draft.customerName}
					onChange={(e) => onSelectCustomerAction("customerName", e.target.value)}
				/>
				<datalist id="customers">
					{customerNames.map((name) => (
						<option key={name} value={name} />
					))}
				</datalist>
			</Field>

			<div className="grid gap-4 sm:grid-cols-2">
				<Field className="gap-1.5">
					<Label>Business name</Label>
					<Input
						list="businesses"
						placeholder="Customer's business name (optional)"
						value={draft.businessName}
						onChange={(e) => onSelectCustomerAction("businessName", e.target.value)}
					/>
					<datalist id="businesses">
						{businessNames.map((name) => (
							<option key={name} value={name} />
						))}
					</datalist>
				</Field>
				<Field className="gap-1.5">
					<Label>Customer ABN</Label>
					<Input
						value={draft.abn}
						placeholder="00 000 000 000 (optional)"
						onChange={(e) => onChangeAction({ abn: e.target.value })}
					/>
				</Field>
			</div>

			<Field className="gap-1.5">
				<Label>Customer email</Label>
				<Input
					type="email"
					value={draft.email}
					placeholder="customer@example.com"
					onChange={(e) => onChangeAction({ email: e.target.value })}
				/>
			</Field>

			<Field className="gap-1.5">
				<Label>Customer address</Label>
				<Input
					value={draft.address}
					placeholder="Street address, suburb, state and postcode"
					onChange={(e) => onChangeAction({ address: e.target.value })}
				/>
			</Field>

			<div className="grid gap-4 sm:grid-cols-2">
				<Field className="gap-1.5">
					<Label>Issue date</Label>
					<FormDatePicker
						value={draft.issueDate}
						onChange={(issueDate) => onChangeAction({ issueDate })}
						placeholder="Select issue date"
					/>
				</Field>
				<Field className="gap-1.5">
					<Label>Due date</Label>
					<FormDatePicker
						value={draft.dueDate}
						onChange={(dueDate) => onChangeAction({ dueDate })}
						placeholder="Select due date"
					/>
				</Field>
			</div>
		</section>
	);
}
