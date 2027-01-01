import type { LineItemsLayoutProps } from "./LineItemsTable";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { fmt } from "@/lib/ledger";

import { lineAmount } from "./invoice-form";

// Mobile layout
export const LineItemCards = ({ items, onUpdateAction, onRemoveAction }: LineItemsLayoutProps) => {
	return (
		<div className="space-y-3 sm:hidden">
			{items.map((item, i) => {
				const amount = lineAmount(item);

				return (
					<div key={i} className="space-y-3 rounded-xl border p-3">
						<div className="flex items-center justify-between">
							<Label>Description</Label>
							{items.length > 1 && (
								<div className="p-2">
									<Button
										variant="ghost"
										size="sm"
										className="size-8 text-muted-foreground"
										aria-label="Remove line"
										onClick={() => onRemoveAction(i)}
									>
										✕
									</Button>
								</div>
							)}
						</div>

						<Input
							placeholder="Item description"
							value={item.description}
							onChange={(e) => onUpdateAction(i, { description: e.target.value })}
						/>

						<div className="grid grid-cols-2 gap-3">
							<div className="space-y-2">
								<Label>Qty</Label>
								<Input
									type="number"
									min="0"
									step="any"
									value={item.quantity}
									onChange={(e) => onUpdateAction(i, { quantity: e.target.value })}
								/>
							</div>

							<div className="space-y-2">
								<Label>Price</Label>
								<Input
									type="number"
									min="0"
									step="0.01"
									placeholder="0.00"
									value={item.unitPrice}
									onChange={(e) => onUpdateAction(i, { unitPrice: e.target.value })}
								/>
							</div>
						</div>

						<div className="flex justify-between border-t pt-3 text-sm">
							<span className="text-muted-foreground">Line total</span>
							<span className="font-semibold tabular-nums">{fmt(amount)}</span>
						</div>
					</div>
				);
			})}
		</div>
	);
}
