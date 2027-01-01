"use client";

import { hasReceipt, isClaimReady, matchedLine } from "@/components/purchases/claim";
import { StatCard } from "@/components/util/StatCard";
import { StatGrid } from "@/components/util/StatGrid";

import { useLedger } from "@/lib/ledger";
import { statusStyles } from "@/lib/styles";

export function PurchaseStats() {
	const { S } = useLedger();
	const purchases = S.tx.filter((purchase) => purchase.type === "bill");
	const stats = [
		["Claim-ready", purchases.filter((purchase) => isClaimReady(S.bank, purchase)).length, statusStyles.pos],
		["Receipt missing", purchases.filter((purchase) => !hasReceipt(purchase)).length, statusStyles.neg],
		[
			"Paid, not matched to bank",
			purchases.filter((purchase) => purchase.paid && !matchedLine(S.bank, purchase)).length,
			statusStyles.warn,
		],
	] as const;

	return (
		<StatGrid>
			{stats.map(([label, count, colour]) => (
				<StatCard key={label} label={label} value={count} cls={count ? colour : ""} />
			))}
		</StatGrid>
	);
}
