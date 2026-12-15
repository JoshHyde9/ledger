"use client";
import Link from "next/link";
import { type ReactNode, useEffect, useState } from "react";
import { FormDatePicker } from "@/components/FormDatePicker";
import { Field, FormGrid } from "@/components/form-bits";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
export function InvoiceForm({ editing, onDone }: { editing?: Tx; onDone?: () => void } = {}) {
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
			onDone?.();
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
				<FormGrid>
					<Field l="Business name (optional)">
						<Input list="businesses" value={f.business} onChange={(e) => fill("business", e.target.value)} />
					</Field>
					<Field l="Customer">
						<Input list="customers" value={f.name} onChange={(e) => fill("name", e.target.value)} />
					</Field>
					<Field l="Customer ABN (optional)">
						<Input value={f.abn} onChange={(e) => setF({ ...f, abn: e.target.value })} />
					</Field>
					<Field l="Customer email">
						<Input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
					</Field>
					<Field l="Customer address">
						<Input value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} />
					</Field>
					<Field l="Issue date">
						<FormDatePicker
							value={f.date}
							onChange={(date) => setF((s) => ({ ...s, date }))}
							placeholder="Select issue date"
						/>
					</Field>
					<Field l="Due date">
						<FormDatePicker
							value={f.due}
							onChange={(date) => setF((s) => ({ ...s, due: date }))}
							placeholder="Select due date"
						/>
					</Field>
				</FormGrid>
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
				<div className="space-y-2">
					{f.rows.map((r, i) => (
						<div key={i} className="flex flex-wrap items-end gap-2">
							<div className="min-w-48 flex-1">
								<Field l="Description">
									<Input value={r.desc} onChange={(e) => setRow(i, { desc: e.target.value })} />
								</Field>
							</div>
							<div className="w-20">
								<Field l="Qty">
									<Input
										type="number"
										min="0"
										step="any"
										value={r.qty}
										onChange={(e) => setRow(i, { qty: e.target.value })}
									/>
								</Field>
							</div>
							<div className="w-36">
								<Field l={"Unit price" + (tax ? " (ex GST)" : "")}>
									<Input
										type="number"
										min="0"
										step="0.01"
										value={r.price}
										onChange={(e) => setRow(i, { price: e.target.value })}
									/>
								</Field>
							</div>
							{tax && (
								<Label className="h-9 font-normal">
									<Checkbox checked={r.gst} onCheckedChange={(v) => setRow(i, { gst: v === true })} /> GST
								</Label>
							)}
							{f.rows.length > 1 && (
								<Button
									variant="ghost"
									size="sm"
									aria-label="Remove line"
									onClick={() => setF((s) => ({ ...s, rows: s.rows.filter((_, j) => j !== i) }))}
								>
									✕
								</Button>
							)}
						</div>
					))}
					<Button variant="outline" size="sm" onClick={() => setF((s) => ({ ...s, rows: [...s.rows, row()] }))}>
						+ Add line
					</Button>
				</div>
				<div className="ml-auto w-64 space-y-1 text-sm">
					{tax && (
						<div className="flex justify-between">
							<span>Subtotal</span>
							<span>{fmt(n)}</span>
						</div>
					)}
					{tax && (
						<div className="flex justify-between">
							<span>GST</span>
							<span>{fmt(g)}</span>
						</div>
					)}
					<div className="flex justify-between font-semibold">
						<span>Total</span>
						<span>{fmt(n + g)}</span>
					</div>
				</div>
				{err && <p className="text-sm text-destructive">{err}</p>}
				<div className="flex gap-2">
					<Button onClick={save}>{editing ? "Save changes" : "Save " + (tax ? "tax invoice" : "invoice")}</Button>
					{editing && (
						<Button variant="outline" onClick={onDone}>
							Cancel
						</Button>
					)}
				</div>
			</CardContent>
		</Card>
	);
}
