import type { Tx } from "@/lib/types";

import { Badge } from "@/components/ui/badge";

import { hasReceipt } from "@/components/purchases/claim";

export const EvidenceBadge = ({ purchase, isReady }: { purchase: Tx; isReady: boolean }) => {
	if (isReady) {
		return <Badge variant="success">Claim-ready</Badge>;
	}

	if (!hasReceipt(purchase)) {
		return <Badge variant="destructive">Receipt missing</Badge>;
	}

	if (!purchase.paid) {
		return <Badge variant="secondary">Awaiting payment</Badge>;
	}

	return <Badge variant="warning">Not matched to bank</Badge>;
};
