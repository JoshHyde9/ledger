"use client";
import { FileText, List, Plus } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useState } from "react";

import { FormDatePicker } from "@/components/form/FormDatePicker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";

import { addDays, fmt, lineGst, lineNet, net, sum, today, useLedger, validAbn } from "@/lib/ledger";
import type { Line, Tx } from "@/lib/types";
import { cn } from "@/lib/utils";

type Kind = "tax" | "std"; // tax = tax invoice (charges GST), std = standard invoice (no GST)
interface Row {
	desc: string;
	qty: string;
	price: string;
	gst: boolean;
}
const toLine = (r: Row, tax: boolean): Line => ({
	desc: r.desc.trim(),
	qty: parseFloat(r.qty) || 0,
	price: parseFloat(r.price) || 0,
	gst: tax && r.gst,
});

// Pass `editing` to change an unpaid invoice instead of creating a new one
export function InvoiceForm({ editing, onDoneAction }: { editing?: Tx; onDoneAction?: () => void } = {}) {
	const { S, A, settings } = useLedger(),
		canTax = settings.gstRegistered;
	const [kind, setKind] = useState<Kind>(editing ? (editing.gst ? "tax" : "std") : canTax ? "tax" : "std");
	const tax = kind === "tax" && canTax;
	const row = (): Row => ({ desc: "", qty: "1", price: "", gst: true });
	const blank = () => ({
		business: "",
		name: "",
		abn: "",
		email: "",
		address: "",
		date: today(),
		due: addDays(14),
		rows: [row()],
	});

	const init = () => {
		if (!editing) return blank();
		// Older invoices have no line items, so show their total as a single line
		const ls: Line[] = editing.lines ?? [
			{ desc: editing.desc || "Services", qty: 1, price: Math.round(net(editing) * 100) / 100, gst: editing.gst },
		];
		const c = editing.customer ?? {};
		return {
			business: c.business || "",
			name: editing.party,
			abn: c.abn || "",
			email: c.email || "",
			address: c.address || "",
			date: editing.date,
			due: editing.due,
			rows: ls.map((l) => ({
				desc: l.desc,
				qty: String(l.qty),
				price: String(l.price),
				gst: editing.gst ? l.gst : true,
			})),
		};
	};
	const [f, setF] = useState(init),
		[err, setErr] = useState("");

	const setRow = (i: number, p: Partial<Row>) =>
		setF((s) => ({ ...s, rows: s.rows.map((r, j) => (j === i ? { ...r, ...p } : r)) }));
	const names = [...new Set(S.tx.filter((t) => t.type === "inv").map((t) => t.party))];
	const businesses = [
		...new Set(S.tx.filter((t) => t.type === "inv" && t.customer?.business).map((t) => t.customer?.business || "")),
	];
	// Picking a known customer or business fills in the rest of their details (only while those are still empty)
	const fill = (k: "name" | "business", v: string) => {
		const p = S.tx.find(
			(t) => t.type === "inv" && t.customer && (k === "name" ? t.party === v : t.customer.business === v),
		);
		setF((s) => {
			const next = k === "name" ? { ...s, name: v } : { ...s, business: v };
			if (!p || s.abn || s.email || s.address) return next;
			const c = p.customer ?? {};
			return {
				...next,
				name: k === "name" ? v : s.name || p.party,
				business: k === "business" ? v : s.business || c.business || "",
				abn: c.abn || "",
				email: c.email || "",
				address: c.address || "",
			};
		});
	};

	const ls = f.rows.map((r) => toLine(r, tax)),
		n = sum(ls, lineNet),
		g = sum(ls, lineGst);
	const save = () => {
		const good = ls.filter((l) => l.desc && l.qty > 0 && l.price > 0);
		if (!(f.name.trim() || f.business.trim()) || !good.length) {
			setErr("Add a customer or business name and at least one line with a description, quantity and price.");
			return;
		}
		if (tax && !good.some((l) => l.gst)) {
			setErr("A tax invoice needs GST on at least one line. For a sale with no GST, switch to Invoice.");
			return;
		}
		const gn = sum(good, lineNet),
			gg = sum(good, lineGst);
		const inv = {
			type: "inv" as const,
			party: f.name.trim() || f.business.trim(),
			desc: good[0].desc + (good.length > 1 ? ` +${good.length - 1} more` : ""),
			date: f.date.replace(/\s/g, ""),
			due: f.due.replace(/\s/g, ""),
			amt: Math.round((gn + gg) * 100) / 100,
			gst: gg > 0,
			lines: good,
			customer: { business: f.business.trim(), abn: f.abn.trim(), address: f.address.trim(), email: f.email.trim() },
		};
		if (editing) {
			A.updateTx(editing.id, inv);
			onDoneAction?.();
			return;
		}
		A.addTx(inv);
		setF(blank());
		setErr("");
	};
	const choice = (k: Kind, title: string, hint: ReactNode, off = false) => (
		<button
			type="button"
			disabled={off}
			aria-pressed={kind === k && !off}
			onClick={() => {
				setKind(k);
				setErr("");
			}}
			className={cn(
				"flex-1 rounded-lg border p-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50",
				kind === k && !off ? "border-primary bg-primary/5 ring-1 ring-primary" : "hover:bg-accent",
			)}
		>
			<div className="font-medium">{title}</div>
			<div className="text-sm text-muted-foreground">{hint}</div>
		</button>
	);
	return (
		<Card>
			<CardHeader>
				<CardTitle>{editing ? "Edit " + editing.ref : "New " + (tax ? "tax invoice" : "invoice")}</CardTitle>
				<CardDescription>
					{editing ? `Edit ${editing.ref}'s information.` : "Enter your business and customer information."}
				</CardDescription>
			</CardHeader>
			<CardContent className="space-y-4">
				<div role="group" aria-label="Document type" className="flex flex-col gap-2 sm:flex-row">
					{choice("std", "Invoice", "For sales without GST. No GST is added or shown.")}
					{choice(
						"tax",
						"Tax invoice",
						canTax
							? "For sales that include GST. Shows the GST on each line and in the total."
							: "Needs GST registration. Turn it on in Settings.",
						!canTax,
					)}
				</div>
				{tax && !validAbn(settings.abn) && (
					<p className="text-sm text-amber-700 dark:text-amber-400">
						A tax invoice needs your business name and a valid ABN. Add them in{" "}
						<Link href="/settings" className="underline">
							Settings
						</Link>
						.
					</p>
				)}
				{!tax && !settings.name && (
					<p className="text-sm text-amber-700 dark:text-amber-400">
						Add your business name in{" "}
						<Link href="/settings" className="underline">
							Settings
						</Link>{" "}
						so it appears on invoices.
					</p>
				)}

				<Separator />

				<div className="space-y-6 md:p-5">
					<section className="space-y-4">
						<div className="flex items-center gap-2">
							<FileText className="size-4 text-muted-foreground " />
							<h3 className="font-semibold">Invoice Details</h3>
						</div>

						<div className="space-y-2">
              <Field className="gap-1.5">
                <Label>Customer name</Label>
								<Input
									list="customers"
									placeholder="Customer name"
									value={f.name}
									onChange={(e) => fill("name", e.target.value)}
								/>
							</Field>
						</div>

						<div className="grid gap-4 sm:grid-cols-2">
							<div className="space-y-2">
                <Field className="gap-1.5">
                  <Label>Business name</Label>
									<Input
										list="businesses"
										placeholder="Customer's business name (optional)"
										value={f.business}
										onChange={(e) => fill("business", e.target.value)}
									/>
								</Field>
							</div>

							<div className="space-y-2">
                <Field className="gap-1.5">
                  <Label>Customer ABN</Label>
									<Input
										value={f.abn}
										placeholder="00 000 000 000 (optional)"
										onChange={(e) => setF({ ...f, abn: e.target.value })}
									/>
								</Field>
							</div>
						</div>

						<div className="space-y-2">
              <Field className="gap-1.5">
                <Label>Customer email</Label>
								<Input
									type="email"
									value={f.email}
									placeholder="customer@example.com"
									onChange={(e) => setF({ ...f, email: e.target.value })}
								/>
							</Field>
						</div>

						<div className="space-y-2">
              <Field className="gap-1.5">
                <Label>Customer address</Label>
								<Input
									value={f.address}
									placeholder="Street address, suburb, state and postcode"
									onChange={(e) => setF({ ...f, address: e.target.value })}
								/>
							</Field>
						</div>

						<div className="grid gap-4 sm:grid-cols-2">
							<div className="space-y-2">
                <Field className="gap-1.5">
                  <Label>Issue date</Label>
									<FormDatePicker
										value={f.date}
										onChange={(date) => setF((s) => ({ ...s, date }))}
										placeholder="Select issue date"
									/>
								</Field>
							</div>
							<div className="space-y-2">
                <Field className="gap-1.5">
                  <Label>Due date</Label>
									<FormDatePicker
										value={f.due}
										onChange={(date) => setF((s) => ({ ...s, due: date }))}
										placeholder="Select due date"
									/>
								</Field>
							</div>
						</div>
					</section>

					<Separator />

					<datalist id="customers">
						{names.map((x) => (
							<option key={x} value={x} />
						))}
					</datalist>
					<datalist id="businesses">
						{businesses.map((x) => (
							<option key={x} value={x} />
						))}
					</datalist>

					{/* Invoice Items */}
					<section className="space-y-4">
						<div className="flex items-center justify-between gap-3">
							<div className="flex items-center gap-2">
								<List className="h-4 w-4 text-muted-foreground" />
								<h3 className="font-semibold">Invoice items</h3>
							</div>

							<Badge variant="secondary">
								{f.rows.length} {f.rows.length === 1 ? "item" : "items"}
							</Badge>
						</div>

						{/* Desktop View */}
						<div className="hidden overflow-hidden rounded-xl border sm:block">
							<table className="w-full text-sm">
								<thead className="border-b bg-muted/30 text-muted-foreground">
									<tr>
										<th className="px-3 py-2 text-left font-medium">Description</th>
										<th className="w-20 px-3 py-2 text-left font-medium">Qty</th>
										<th className="w-28 px-3 py-2 text-left font-medium">Price</th>
										<th className="w-28 px-3 py-2 text-right font-medium">Total {tax ? "ex GST" : ""}</th>
										<th className="w-10 px-2 py-2" />
									</tr>
								</thead>

								<tbody className="divide-y">
									{f.rows.map((r, i) => {
										const amount = Number(r.qty) > 0 && Number(r.price) >= 0 ? Number(r.qty) * Number(r.price) : 0;

										return (
											<tr key={i}>
												<td className="p-2">
													<Input
														value={r.desc}
														aria-label="Item description"
														placeholder="Description"
														className="border-transparent bg-transparent shadow-none focus-visible:border-input focus-visible:bg-background"
														onChange={(e) => setRow(i, { desc: e.target.value })}
													/>
												</td>

												<td className="p-2">
													<Input
														aria-label="Quantity"
														type="number"
														min="0"
														step="any"
														value={r.qty}
														onChange={(e) => setRow(i, { qty: e.target.value })}
														className="border-transparent bg-transparent px-2 shadow-none focus-visible:border-input focus-visible:bg-background"
													/>
												</td>

												<td className="p-2">
													<Input
														type="number"
														min="0"
														step="0.01"
														value={r.price}
														onChange={(e) => setRow(i, { price: e.target.value })}
														className="border-transparent bg-transparent px-2 shadow-none focus-visible:border-input focus-visible:bg-background"
													/>
												</td>

												<td className="px-3 py-2 text-right font-medium tabular-nums">{amount}</td>

												{f.rows.length > 1 && (
													<td className="p-2">
														<Button
															variant="ghost"
															size="sm"
															className="size-8 text-muted-foreground"
															aria-label="Remove line"
															onClick={() => setF((s) => ({ ...s, rows: s.rows.filter((_, j) => j !== i) }))}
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

						{/* Mobile View */}
						<div className="space-y-3 sm:hidden">
							{f.rows.map((r, i) => {
								const amount = Number(r.qty) > 0 && Number(r.price) >= 0 ? Number(r.qty) * Number(r.price) : 0;

								return (
									<div key={i} className="space-y-3 rounded-xl border p-3">
										<div className="flex items-center justify-between">
											<Label>Description</Label>
											{f.rows.length > 1 && (
												<div className="p-2">
													<Button
														variant="ghost"
														size="sm"
														className="size-8 text-muted-foreground"
														aria-label="Remove line"
														onClick={() => setF((s) => ({ ...s, rows: s.rows.filter((_, j) => j !== i) }))}
													>
														✕
													</Button>
												</div>
											)}
										</div>

										<Input
											placeholder="Item description"
											value={r.desc}
											onChange={(e) => setRow(i, { desc: e.target.value })}
										/>

										<div className="grid grid-cols-2 gap-3">
											<div className="space-y-2">
												<Label>Qty</Label>
												<Input
													type="number"
													min="0"
													step="any"
													value={r.qty}
													onChange={(e) => setRow(i, { qty: e.target.value })}
												/>
											</div>

											<div className="space-y-2">
												<Label>Price</Label>
												<Input
													type="number"
													min="0"
													step="0.01"
													placeholder="0.00"
													value={r.price}
													onChange={(e) => setRow(i, { price: e.target.value })}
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

						<Button
							type="button"
							variant="ghost"
							size="sm"
							className="px-2 text-muted-foreground hover:text-foreground"
							onClick={() => setF((s) => ({ ...s, rows: [...s.rows, row()] }))}
						>
							<Plus className="size-4" />
							Add line item
						</Button>
					</section>

					<Separator />

					{/* Totals */}
					<section className="space-y-3">
						<div className="flex justify-between text-sm">
							<span className="text-muted-foreground">Subtotal (ex GST)</span>
							<span className="tabular-nums">{fmt(n)}</span>
						</div>

						<div className="flex justify-between text-sm">
							<span className="text-muted-foreground">GST</span>
							<span className="tabular-nums">{fmt(g)}</span>
						</div>

						<Separator />

						<div className="flex items-center justify-between gap-4 py-1">
							<span className="font-semibold">Total AUD</span>
							<span className="text-2xl font-bold tracking-tight tabular-nums">{fmt(n + g)}</span>
						</div>
					</section>
				</div>

				<Separator />

				{/* Footer */}
				<div className="flex items-center justify-end gap-3 p-4">
					<div className="flex gap-2">
						<Button type="button" variant="outline" onClick={onDoneAction}>
							Cancel
						</Button>

						<Button type="button" onClick={save}>
							{editing ? "Save changes" : "Save invoice"}
						</Button>
					</div>
				</div>

				<div className="text-center">{err && <p className="text-sm text-destructive">{err}</p>}</div>
			</CardContent>
		</Card>
	);
}
