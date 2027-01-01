import type { Tx } from "@/lib/types";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

import { useDialog } from "@/components/DialogProvider";
import { hasReceipt, isClaimReady, matchedLine } from "@/components/purchases/claim";
import { EvidenceBadge } from "@/components/purchases/EvidenceBadge";
import { PurchaseCard } from "@/components/purchases/PurchaseCard";
import { ReceiptCell } from "@/components/purchases/ReceiptCell";

import { status, useLedger } from "@/lib/ledger";

type Filter = "all" | "todo" | "ready";
const filterTabs: [Filter, string][] = [
	["all", "All"],
	["todo", "Needs evidence"],
	["ready", "Claim-ready"],
];

export const PurchaseList = () => {
	const { S, A } = useLedger();
	const dialog = useDialog();

	const [filter, setFilter] = useState<Filter>("all");

	const purchases = S.tx.filter((purchase) => purchase.type === "bill");
	const filterPurchases = (option: Filter) =>
		purchases.filter((purchase) => option === "all" || (option === "ready") === isClaimReady(S.bank, purchase));

	const visiblePurchases = filterPurchases(filter).sort(
		(first, second) => second.date.localeCompare(first.date) || second.id - first.id,
	);

	const confirmDelete = async (purchase: Tx) => {
		const ok = await dialog({
			title: "Delete this purchase?",
			description: hasReceipt(purchase)
				? `Delete this purchase and its ${purchase.receipts?.length} receipt file(s)? You need to keep business records for at least 5 years.`
				: "Delete this entry?",
			confirmLabel: "Delete purchase",
			destructive: true,
    });

		if (ok) A.del(purchase.id)
  };

	return (
		<>
			<fieldset className="flex flex-wrap gap-2" aria-label="Filter purchases">
				{filterTabs.map(([option, label]) => (
					<Button
						key={option}
						size="sm"
						variant={filter === option ? "default" : "outline"}
						aria-pressed={filter === option}
						onClick={() => setFilter(filter)}
					>
						{label} ({filterPurchases(option).length})
					</Button>
				))}
			</fieldset>

			<div className="space-y-3">
				{visiblePurchases.map((purchase) => (
					<PurchaseCard
						key={purchase.id}
						purchase={purchase}
						status={status(purchase)}
						statement={matchedLine(S.bank, purchase)}
						hasReceipt={hasReceipt(purchase)}
						receipt={<ReceiptCell purchase={purchase} />}
						evidence={<EvidenceBadge purchase={purchase} isReady={isClaimReady(S.bank, purchase)} />}
						onCategoryChangeAction={(value) => A.setCategory(purchase.id, value ? Number(value) : null)}
						onPayAction={() => A.pay(purchase.id)}
						onDeleteAction={() => confirmDelete(purchase)}
					/>
				))}
				{!visiblePurchases.length && (
					<Card>
						<CardContent className="p-8 text-center text-sm text-muted-foreground">
							{purchases.length
								? "No purchases match this filter."
								: "No purchases yet. Add one above, then attach its receipt."}
						</CardContent>
					</Card>
				)}
			</div>
		</>
	);
};
