"use client";

import type { Tx } from "@/lib/types";

import { MoreHorizontal } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";

import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";

import { fmt, gst } from "@/lib/ledger";

type SalesCardProps = {
	invoice: Tx;
	status: string;
	lastSent?: string | null;
	onEmailAction: (invoice: Tx) => void;
	onEditAction: (invoice: Tx) => void;
	onPayAction: (invoice: Tx) => void;
	onDeleteAction: (invoice: Tx) => void;
	onDuplicateAction: (invoice: Tx) => void;
};

export const SalesCard = ({
	invoice: t,
	status: s,
	lastSent: sent,
	onEmailAction,
	onEditAction,
	onPayAction,
	onDeleteAction,
	onDuplicateAction,
}: SalesCardProps) => {
	const movingToFormRef = useRef(false);

	return (
		<Card className="border-border/70 shadow-sm py-3 md:py-6">
			<CardContent className="px-3 md:px-6">
				<div className="rounded-xl border bg-card p-4 transition-colors hover:border-border/80 md:p-5">
					{/* Header */}
					<div className="flex flex-wrap items-start justify-between gap-4">
						<div className="min-w-0 space-y-2">
							<div className="flex flex-wrap items-center gap-2">
								<span className="font-semibold tracking-tight">{t.ref}</span>

								<Badge variant={t.gst ? "default" : "secondary"}>{t.gst ? "Tax invoice" : "Invoice"}</Badge>
							</div>

							{/* Customer */}
							<div className="space-y-0.5">
								<p className="font-medium">{t.customer?.business || t.party}</p>

								{t.customer?.business && t.party !== t.customer.business && (
									<p className="text-sm text-muted-foreground">{t.party}</p>
								)}
							</div>
						</div>

						{/* Amount and status */}
						<div className="flex shrink-0 flex-col items-end gap-2">
							<span className="text-lg font-semibold tabular-nums tracking-tight">{fmt(t.amt)}</span>

							<Badge variant={s === "Paid" ? "success" : s === "Overdue" ? "destructive" : "warning"}>{s}</Badge>
						</div>
					</div>

					<Separator className="my-4" />

					{/* Invoice metadata */}
					<div className="grid grid-cols-3 gap-4">
						<div className="space-y-1">
							<p className="text-xs text-muted-foreground">Issued</p>
							<p className="text-sm font-medium">{t.date}</p>
						</div>

						<div className="space-y-1">
							<p className="text-xs text-muted-foreground">Due</p>
							<p className="text-sm font-medium">{t.due}</p>
						</div>

						<div className="space-y-1">
							<p className="text-xs text-muted-foreground">GST</p>
							<p className="text-sm font-medium tabular-nums">{t.gst ? fmt(gst(t)) : "—"}</p>
						</div>
					</div>

					<Separator className="my-4" />

					{/* Actions */}
					<div className="flex flex-wrap items-center justify-between gap-3">
						<p className="text-xs text-muted-foreground">{sent ? `Emailed ${sent}` : "Not emailed"}</p>

						<div className="flex items-center gap-2">
							<Link href={`/invoices/${t.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
								View
							</Link>

							<Button variant="outline" size="sm" onClick={() => onEmailAction(t)}>
								Email
							</Button>

							<DropdownMenu>
								<DropdownMenuTrigger asChild>
									<Button variant="outline" size="sm" aria-label="More invoice actions">
										<MoreHorizontal className="size-4" />
									</Button>
								</DropdownMenuTrigger>

								<DropdownMenuContent
									align="end"
									className="border-border bg-card text-card-foreground shadow-lg"
									onCloseAutoFocus={(e) => {
										// Stops focus returning to the MoreHorizontal button to stop the smooth scroll from grabbing onto it
										if (movingToFormRef.current) e.preventDefault();
										movingToFormRef.current = false;
									}}
								>
									{!t.paid && (
										<>
											<DropdownMenuItem
												onClick={() => {
													movingToFormRef.current = true;
													onEditAction(t);
												}}
											>
												Edit invoice
											</DropdownMenuItem>
											<DropdownMenuItem onClick={() => onPayAction(t)}>Mark as paid</DropdownMenuItem>
											<DropdownMenuSeparator />
										</>
									)}

									<DropdownMenuItem
										onClick={() => {
											movingToFormRef.current = true;
											onDuplicateAction(t);
										}}
									>
										Duplicate invoice
									</DropdownMenuItem>

									<DropdownMenuItem
										className="text-destructive focus:text-destructive"
										onClick={() => onDeleteAction(t)}
									>
										Delete invoice
									</DropdownMenuItem>
								</DropdownMenuContent>
							</DropdownMenu>
						</div>
					</div>
				</div>
			</CardContent>
		</Card>
	);
};
