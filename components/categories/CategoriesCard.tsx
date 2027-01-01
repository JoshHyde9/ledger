"use client";

import type { Category } from "@/lib/types";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";

import { ATO_GROUPS } from "@/lib/categories";
import { useLedger } from "@/lib/ledger";

function Item({ c, used }: { c: Category; used: number }) {
	const { A, S } = useLedger(),
		[name, setName] = useState(c.name),
		[err, setErr] = useState("");
	const save = () => {
		const n = name.trim();
		if (n === c.name) return;
		if (!n) {
			setName(c.name);
			return;
		}
		if (S.categories.some((x) => x.id !== c.id && x.name.toLowerCase() === n.toLowerCase())) {
			setErr("You already have a category with that name.");
			setName(c.name);
			return;
		}
		setErr("");
		A.updateCategory(c.id, { name: n });
	};
	return (
		<div
			className={
				"grid gap-2 border-b py-2 last:border-0 sm:grid-cols-[1fr_1fr_auto] sm:items-center " +
				(c.archived ? "opacity-60" : "")
			}
		>
			<div>
				<Input
					aria-label="Category name"
					value={name}
					maxLength={60}
					onChange={(e) => setName(e.target.value)}
					onBlur={save}
				/>
				{err && <p className="mt-1 text-xs text-destructive">{err}</p>}
			</div>
			<NativeSelect
				aria-label={`Tax return item for ${c.name}`}
				value={c.ato}
				onChange={(e) => A.updateCategory(c.id, { ato: e.target.value })}
			>
				{ATO_GROUPS.map((g) => (
					<option key={g} value={g}>
						{g}
					</option>
				))}
			</NativeSelect>
			<div className="flex items-center justify-end gap-2 text-sm text-muted-foreground">
				<span>
					{used} {used === 1 ? "purchase" : "purchases"}
				</span>
				<Button variant="outline" size="sm" onClick={() => A.updateCategory(c.id, { archived: !c.archived })}>
					{c.archived ? "Restore" : "Archive"}
				</Button>
			</div>
		</div>
	);
}

// Add, rename and archive expense categories, and say which tax return item each one belongs to
export function CategoriesCard() {
	const { S, A } = useLedger(),
		[name, setName] = useState(""),
		[ato, setAto] = useState<string>("All other expenses"),
		[err, setErr] = useState("");
	const use = (id: number) => S.tx.filter((t) => t.type === "bill" && t.categoryId === id).length;
	const add = () => {
		const n = name.trim();
		if (!n) {
			setErr("Enter a name.");
			return;
		}
		if (S.categories.some((c) => c.name.toLowerCase() === n.toLowerCase())) {
			setErr("You already have a category with that name.");
			return;
		}
		setErr("");
		setName("");
		A.addCategory(n, ato);
	};
	const sorted = [...S.categories].sort(
		(a, b) => Number(a.archived) - Number(b.archived) || a.name.localeCompare(b.name),
	);
	return (
		<Card>
			<CardHeader>
				<CardTitle>Expense categories</CardTitle>
			</CardHeader>
			<CardContent className="space-y-4">
				<p className="text-sm text-muted-foreground">
					Each purchase gets a category, and each category belongs to an item on your tax return. Accounting fees,
					advertising and office supplies all go under “All other expenses”. Equipment you keep for years is usually
					depreciated or written off rather than claimed in full at once, so check that one with your tax agent.
					Archiving hides a category from the lists but keeps it on past purchases.
				</p>
				<div className="grid items-end gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <Field className="gap-1.5">
            <Label>New category</Label>
						<Input
							value={name}
							maxLength={60}
							onChange={(e) => setName(e.target.value)}
							onKeyDown={(e) => e.key === "Enter" && add()}
						/>
					</Field>
          <Field className="gap-1.5">
            <Label>Tax return item</Label>
						<NativeSelect value={ato} onChange={(e) => setAto(e.target.value)}>
							{ATO_GROUPS.map((g) => (
								<option key={g} value={g}>
									{g}
								</option>
							))}
						</NativeSelect>
					</Field>
					<Button onClick={add}>Add</Button>
				</div>
				{err && <p className="text-sm text-destructive">{err}</p>}
				<div>
					{sorted.map((c) => (
						<Item key={c.id} c={c} used={use(c.id)} />
					))}
				</div>
			</CardContent>
		</Card>
	);
}
