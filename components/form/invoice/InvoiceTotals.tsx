import { Separator } from "@/components/ui/separator";

import { fmt } from "@/lib/ledger";

export const InvoiceTotals = ({ subtotal, gstTotal }: { subtotal: number; gstTotal: number }) => {
	return (
		<section className="space-y-3">
			<div className="flex justify-between text-sm">
				<span className="text-muted-foreground">Subtotal (ex GST)</span>
				<span className="tabular-nums">{fmt(subtotal)}</span>
			</div>

			<div className="flex justify-between text-sm">
				<span className="text-muted-foreground">GST</span>
				<span className="tabular-nums">{fmt(gstTotal)}</span>
			</div>

			<Separator />

			<div className="flex items-center justify-between gap-4 py-1">
				<span className="font-semibold">Total AUD</span>
				<span className="text-2xl font-bold tracking-tight tabular-nums">{fmt(subtotal + gstTotal)}</span>
			</div>
		</section>
	);
}
