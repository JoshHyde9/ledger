import { hasReceipt } from "@/components/purchases/claim";
import { Badge } from "@/components/ui/badge";

import type { Tx } from "@/lib/types";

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
