import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import type { InvoiceKind } from "./invoice-form";

interface Props {
	kind: InvoiceKind;
	canChargeGst: boolean;
	onSelectAction: (kind: InvoiceKind) => void;
}

export const InvoiceTypeSelector = ({ kind, canChargeGst, onSelectAction }: Props) => {
	const option = (value: InvoiceKind, title: string, hint: ReactNode, disabled = false) => {
		const selected = kind === value && !disabled;
		return (
			<button
				type="button"
				disabled={disabled}
				aria-pressed={selected}
				onClick={() => onSelectAction(value)}
				className={cn(
					"flex-1 rounded-lg border p-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50",
					selected ? "border-primary bg-primary/5 ring-1 ring-primary" : "hover:bg-accent",
				)}
			>
				<div className="font-medium">{title}</div>
				<div className="text-sm text-muted-foreground">{hint}</div>
			</button>
		);
	};

	return (
		<fieldset aria-label="Document type" className="flex flex-col gap-2 sm:flex-row">
			{option("std", "Invoice", "For sales without GST. No GST is added or shown.")}
			{option(
				"tax",
				"Tax invoice",
				canChargeGst
					? "For sales that include GST. Shows the GST on each line and in the total."
					: "Needs GST registration. Turn it on in Settings.",
				!canChargeGst,
			)}
		</fieldset>
	);
};
