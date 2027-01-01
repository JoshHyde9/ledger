import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

import { fmt } from "@/lib/money";

interface BASSummaryProps {
	gstCollected: number;
	gstPaid: number;
	paygInstalments: number;
}

export function BASSummary({ gstCollected, gstPaid, paygInstalments }: BASSummaryProps) {
	const payable = gstCollected + paygInstalments;
	const refundable = gstPaid;
	const net = payable - refundable;
	const refund = net < 0;

	return (
		<Card>
			<CardHeader>
				<CardTitle>BAS outcome</CardTitle>
			</CardHeader>

			<CardContent className="space-y-4">
				<div className="flex justify-between text-sm">
					<span>GST on sales (1A)</span>
					<span>{fmt(gstCollected)}</span>
				</div>

				<div className="flex justify-between text-sm">
					<span>GST on purchases (1B)</span>
					<span>{fmt(gstPaid)}</span>
				</div>

				<div className="flex justify-between text-sm">
					<span>PAYG instalments (5A)</span>
					<span>{fmt(paygInstalments)}</span>
				</div>

				<Separator />

				<div className="flex justify-between text-sm">
					<span>Amounts payable (8A)</span>
					<span>{fmt(payable)}</span>
				</div>

				<div className="flex justify-between text-sm">
					<span>Amounts refundable (8B)</span>
					<span>{fmt(refundable)}</span>
				</div>

				<Separator />

				<div className="space-y-1">
					<p className="text-sm text-muted-foreground">{refund ? "Estimated refund" : "Estimated amount payable"}</p>

					<p className="text-3xl font-bold tracking-tight tabular-nums">{fmt(Math.abs(net))}</p>

					<p className="text-xs text-muted-foreground">BAS label 9</p>
				</div>
			</CardContent>
		</Card>
	);
}
