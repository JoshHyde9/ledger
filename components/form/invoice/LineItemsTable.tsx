import type { LineItemDraft, } from "./invoice-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { fmt } from "@/lib/money";

import { lineAmount } from "./invoice-form";

export interface LineItemsLayoutProps {
	items: LineItemDraft[];
	onUpdateAction: (index: number, changes: Partial<LineItemDraft>) => void;
	onRemoveAction: (index: number) => void;
}

// Desktop layout
export const LineItemsTable = ({
	items,
	isTaxInvoice,
	onUpdateAction,
	onRemoveAction,
}: LineItemsLayoutProps & { isTaxInvoice: boolean })  =>{
	return (
		<div className="hidden overflow-hidden rounded-xl border sm:block">
			<table className="w-full text-sm">
				<thead className="border-b bg-muted/30 text-muted-foreground">
					<tr>
						<th className="px-3 py-2 text-left font-medium">Description</th>
						<th className="w-20 px-3 py-2 text-left font-medium">Qty</th>
						<th className="w-28 px-3 py-2 text-left font-medium">Price</th>
						<th className="w-28 px-3 py-2 text-right font-medium">Total {isTaxInvoice ? "ex GST" : ""}</th>
						<th className="w-10 px-2 py-2" />
					</tr>
				</thead>

				<tbody className="divide-y">
					{items.map((item, i) => {
						const amount = lineAmount(item);

						return (
							<tr key={i}>
								<td className="p-2">
									<Input
										value={item.description}
										aria-label="Item description"
										placeholder="Description"
										className="border-transparent bg-transparent shadow-none focus-visible:border-input focus-visible:bg-background"
										onChange={(e) => onUpdateAction(i, { description: e.target.value })}
									/>
								</td>

								<td className="p-2">
									<Input
										aria-label="Quantity"
										type="number"
										min="0"
										step="any"
										value={item.quantity}
										onChange={(e) => onUpdateAction(i, { quantity: e.target.value })}
										className="border-transparent bg-transparent px-2 shadow-none focus-visible:border-input focus-visible:bg-background"
									/>
								</td>

								<td className="p-2">
									<Input
										type="number"
										min="0"
										step="0.01"
										value={item.unitPrice}
										onChange={(e) => onUpdateAction(i, { unitPrice: e.target.value })}
										className="border-transparent bg-transparent px-2 shadow-none focus-visible:border-input focus-visible:bg-background"
									/>
								</td>

								<td className="px-3 py-2 text-right font-medium tabular-nums">{fmt(amount)}</td>

								{items.length > 1 && (
									<td className="p-2">
										<Button
											variant="ghost"
											size="sm"
											className="size-8 text-muted-foreground"
											aria-label="Remove line"
											onClick={() => onRemoveAction(i)}
										>
											✕
										</Button>
									</td>
								)}
							</tr>
						);
					})}
				</tbody>
			</table>
		</div>
	);
}
