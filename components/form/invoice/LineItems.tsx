import type { LineItemsLayoutProps, } from "./LineItemsTable";

import { List, Plus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import { LineItemCards } from "./LineItemCards";
import { LineItemsTable } from "./LineItemsTable";

type Props = LineItemsLayoutProps & { isTaxInvoice: boolean; onAddAction: () => void };

export const LineItems = ({ isTaxInvoice, onAddAction, ...layout }: Props) => {
	const count = layout.items.length;

	return (
		<section className="space-y-4">
			<div className="flex items-center justify-between gap-3">
				<div className="flex items-center gap-2">
					<List className="h-4 w-4 text-muted-foreground" />
					<h3 className="font-semibold">Invoice items</h3>
				</div>
				<Badge variant="secondary">
					{count} {count === 1 ? "item" : "items"}
				</Badge>
			</div>

			<LineItemsTable {...layout} isTaxInvoice={isTaxInvoice} />
			<LineItemCards {...layout} />

			<Button
				type="button"
				variant="ghost"
				size="sm"
				className="px-2 text-muted-foreground hover:text-foreground"
				onClick={onAddAction}
			>
				<Plus className="size-4" />
				Add line item
			</Button>
		</section>
	);
};
