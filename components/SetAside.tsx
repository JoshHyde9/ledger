"use client";

import type { Aside } from "@/lib/types";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

import { fmt } from "@/lib/ledger";
import { asideTotal } from "@/lib/tax";

const Line = ({ label, amount }: { label: string; amount: number }) => (
		<div className="flex justify-between gap-3">
			<span>{label}</span>
			<span>{fmt(amount)}</span>
		</div>
	);

// Shown right after a payment is reconciled. The amounts are also saved to the Transfers list.
export const SetAside = ({ notice, onCloseAction }: { notice: Aside; onCloseAction: () => void }) => {
	const total = asideTotal(notice);

	return (
		<Card className="border-primary/50 bg-primary/5">
			<CardContent className="space-y-3">
				<div className="flex items-start justify-between gap-3">
					<div>
						<div className="font-semibold">Payment received · {fmt(notice.amount)}</div>
						<div className="text-sm text-muted-foreground">{notice.label}</div>
					</div>
					<Button variant="ghost" size="sm" onClick={onCloseAction}>
						Dismiss
					</Button>
				</div>
				<div className="max-w-sm space-y-1 text-sm">
					{notice.gst > 0 && <Line label="GST for your BAS" amount={notice.gst} />}
					{notice.tax > 0 && <Line label={`Income tax (${notice.taxRate}%)`} amount={notice.tax} />}
					{notice.super > 0 && <Line label={`Your own super (${notice.superRate}%)`} amount={notice.super} />}
					{total > 0 && (
						<div className="flex justify-between border-t pt-1 font-semibold">
							<span>Move to your tax account</span>
							<span>{fmt(total)}</span>
						</div>
					)}
					{total > 0 && <Line label="Yours to spend" amount={notice.amount - total} />}
				</div>
				{total > 0 ? (
					<p className="text-sm text-muted-foreground">
						Added to your{" "}
						<Link href="/transfers" className="text-primary underline">
							Transfers list
						</Link>
						. Tick it off once you’ve moved the money.
					</p>
				) : (
					<p className="text-sm text-muted-foreground">
						Set your tax and super percentages in{" "}
						<Link href="/settings" className="text-primary underline">
							Settings
						</Link>{" "}
						to see how much to set aside.
					</p>
				)}
			</CardContent>
		</Card>
	);
};
