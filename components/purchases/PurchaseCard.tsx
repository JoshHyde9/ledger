"use client";

import { ChevronDown, ChevronUp, ExternalLink, Landmark, ReceiptText, Trash2 } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useState } from "react";
import { CategorySelect } from "@/components/categories/CategorySelect";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { fmt, gst } from "@/lib/ledger";
import type { BankLine, Tx } from "@/lib/types";

type PurchaseCardProps = {
	purchase: Tx;
	status: string;
	statement: BankLine | undefined;
	hasReceipt: boolean;
	receipt: ReactNode;
	evidence: ReactNode;
	onCategoryChangeAction: (value: string) => void;
	onPayAction: () => void;
	onDeleteAction: () => void;
};

// Reusable detail field
const Detail = ({ label, value }: { label: string; value: string }) => {
	return (
		<div className="min-w-0 space-y-1">
			<p className="text-xs text-muted-foreground">{label}</p>
			<p className="truncate text-sm font-medium">{value}</p>
		</div>
	);
};

export const PurchaseCard = ({
	purchase: t,
	status,
	statement,
	hasReceipt,
	receipt,
	evidence,
	onCategoryChangeAction,
	onPayAction,
	onDeleteAction,
}: PurchaseCardProps) => {
	const [expanded, setExpanded] = useState(false);

	const statusVariant = (status === "Paid" ? "success" : status === "Overdue" ? "destructive" : "warning") as
		| "success"
		| "destructive"
		| "warning";

	return (
		<Card className="overflow-hidden transition-colors">
			<CardContent>
				<div className="space-y-3.5">
					{/* Purchase summary */}
					<div className="flex items-start justify-between gap-4">
						<div className="min-w-0 space-y-1">
							<div className="flex flex-wrap items-center gap-2">
								<h3 className="font-semibold">{t.party}</h3>

								<Badge variant={statusVariant}>{status}</Badge>
							</div>

							<p className="text-xs text-muted-foreground">
								{t.ref} · {t.date}
							</p>
						</div>

						<div className="shrink-0 text-right">
							<p className="text-xl font-semibold tracking-tight tabular-nums sm:text-2xl">{fmt(t.amt)}</p>

							<p className="text-xs text-muted-foreground">
								{t.gst ? `Including ${fmt(gst(t))} GST` : "No GST claimed"}
							</p>
						</div>
					</div>

					{/* Description */}
					<p className="text-sm text-muted-foreground">{t.desc}</p>

					{/* Evidence summary */}
					<div className="flex flex-wrap items-center gap-2 border-t pt-3">
						<Badge variant="outline" className="gap-1.5 font-normal">
							<ReceiptText className={`size-3.5 ${hasReceipt ? "text-emerald-500" : "text-muted-foreground"}`} />
							{hasReceipt ? "Receipt attached" : "Missing receipt"}
						</Badge>

						<Badge variant="outline" className="gap-1.5 font-normal">
							<Landmark className={`size-3.5 ${statement ? "text-emerald-500" : "text-muted-foreground"}`} />
							{statement ? "Bank matched" : "Not matched"}
						</Badge>

						{evidence}
					</div>

					{/* Expandable details */}
					<div className="border-t">
						<button
							type="button"
							onClick={() => setExpanded(!expanded)}
							aria-expanded={expanded}
							className="flex w-full items-center justify-between py-3 text-sm font-medium transition-colors hover:text-primary"
						>
							{expanded ? "Hide details" : "View details"}

							{expanded ? (
								<ChevronUp className="size-4 text-muted-foreground" />
							) : (
								<ChevronDown className="size-4 text-muted-foreground" />
							)}
						</button>

						{expanded && (
							<div className="space-y-4 pb-1 animate-in fade-in slide-in-from-top-1 duration-200">
								{/* Purchase information */}
								<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
									<div className="space-y-1">
										<p className="text-xs text-muted-foreground">Supplier</p>
										<p className="text-sm font-medium">{t.party}</p>
									</div>

									<div className="space-y-1">
										<p className="text-xs text-muted-foreground">Reference</p>
										<p className="text-sm font-medium">{t.ref}</p>
									</div>

									<div className="space-y-1">
										<p className="text-xs text-muted-foreground">GST</p>
										<p className="text-sm font-medium tabular-nums">{t.gst ? fmt(gst(t)) : "—"}</p>
									</div>

									<div className="space-y-1">
										<p className="text-xs text-muted-foreground">Payment status</p>
										<p className="text-sm font-medium">{status}</p>
									</div>
								</div>

								{/* Category */}
								<div className="space-y-2">
									<p className="text-xs font-medium text-muted-foreground">CATEGORY</p>

									<CategorySelect
										compact
										value={t.categoryId ? String(t.categoryId) : ""}
										onChangeAction={onCategoryChangeAction}
									/>
								</div>

								{/* Supporting documents */}
								<div className="space-y-3 border-t pt-4">
									<h4 className="text-sm font-semibold">Supporting documents</h4>

									<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
										{/* Receipt */}
										<div className="rounded-lg border p-3 space-y-3">
											<div className="flex items-center justify-between">
												<ReceiptText className="size-5 text-muted-foreground" />

												<Badge variant={hasReceipt ? "success" : "warning"}>
													{hasReceipt ? "Attached" : "Missing"}
												</Badge>
											</div>

											<div>
												<p className="text-sm font-medium">Receipt / tax invoice</p>
												<div className="mt-1 text-xs text-muted-foreground">{receipt}</div>
											</div>
										</div>

										{/* Bank statement */}
										<div className="rounded-lg border p-3 space-y-3">
											<div className="flex items-center justify-between">
												<Landmark className="size-5 text-muted-foreground" />

												<Badge variant={statement ? "success" : "warning"}>
													{statement ? "Matched" : "Not matched"}
												</Badge>
											</div>

											<div>
												<p className="text-sm font-medium">Bank statement</p>

												{statement ? (
													<a href={`/purchases/${t.id}`} className="mt-1 block text-xs text-primary hover:underline">
														{statement.date} · {fmt(Math.abs(statement.amt))}
													</a>
												) : (
													<p className="mt-1 text-xs text-muted-foreground">No matching transaction</p>
												)}
											</div>
										</div>
									</div>
								</div>

								{/* Actions */}
								<div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4">
									<Button variant="outline" size="sm" asChild>
										<Link href={`/purchases/${t.id}`}>
											View purchase
											<ExternalLink className="ml-2 size-3.5" />
										</Link>
									</Button>

									<div className="flex items-center gap-2">
										{!t.paid && (
											<Button variant="outline" size="sm" onClick={onPayAction}>
												Mark paid
											</Button>
										)}

										<Button
											variant="ghost"
											size="sm"
											className="size-9 text-muted-foreground hover:text-destructive"
											aria-label="Delete purchase"
											onClick={onDeleteAction}
										>
											<Trash2 className="size-4" />
										</Button>
									</div>
								</div>
							</div>
						)}
					</div>
				</div>
			</CardContent>
		</Card>
	);
};
