"use client";

import { ClaimGuide } from "@/components/purchases/ClaimGuide";
import { PurchaseForm } from "@/components/purchases/PurchaseForm";
import { PurchaseList } from "@/components/purchases/PurchaseList";
import { PurchaseStats } from "@/components/purchases/PurchaseStats";

import { Page } from "@/components/util/Page";

export function PurchasesView() {
	return (
		<Page title="Purchases">
			<ClaimGuide />
			<PurchaseStats />
			<PurchaseForm />
			<PurchaseList />
		</Page>
	);
}
