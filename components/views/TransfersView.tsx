"use client";

import type { Aside, BankLine } from "@/lib/types";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";

import { Page } from "@/components/util/Page";

import { fmt, sum, useLedger } from "@/lib/ledger";
import { asideTotal } from "@/lib/tax";

type Row = BankLine & { aside: Aside };
const parts = (a: Aside) =>
	[a.gst > 0 && `GST ${fmt(a.gst)}`, a.tax > 0 && `Tax ${fmt(a.tax)}`, a.super > 0 && `Super ${fmt(a.super)}`]
		.filter(Boolean)
		.join(" · ");

function Item({ b, done, onTick }: { b: Row; done: boolean; onTick: () => void }) {
	return (
		<label className="flex cursor-pointer items-start gap-3 border-b py-3 last:border-0">
			<Checkbox className="mt-1" checked={done} onCheckedChange={onTick} />
			<div className="min-w-0 flex-1">
				<div className="flex justify-between gap-3">
					<span className="font-medium">{b.aside.label}</span>
					<span className="font-semibold">{fmt(asideTotal(b.aside))}</span>
				</div>
				<div className="text-sm text-muted-foreground">
					{b.date} · received {fmt(b.aside.amount)}
					{done && b.transferredOn ? " · moved " + b.transferredOn.split("-").reverse().join("/") : ""}
				</div>
				<div className="text-sm text-muted-foreground">{parts(b.aside)}</div>
			</div>
		</label>
	);
}

// Every reconciled payment with something to set aside stays here until you tick it off
export function TransfersView() {
	const { S, A } = useLedger();
	const rows = S.bank
		.filter((b): b is Row => !!b.aside && asideTotal(b.aside) > 0)
		.sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
	const todo = rows.filter((b) => !b.transferredOn),
		done = rows.filter((b) => b.transferredOn).slice(0, 15);
	const k = (key: "gst" | "tax" | "super") => sum(todo, (b) => b.aside[key]);
	return (
		<Page title="Transfers">
			<Card>
				<CardContent className="space-y-3">
					<div>
						<div className="text-sm text-muted-foreground">Waiting to move to your tax account</div>
						<div className="text-3xl font-semibold">{fmt(sum(todo, (b) => asideTotal(b.aside)))}</div>
						<div className="text-sm text-muted-foreground">
							{todo.length} {todo.length === 1 ? "payment" : "payments"}
						</div>
					</div>
					{todo.length > 0 && (
						<div className="max-w-xs space-y-1 text-sm">
							{k("gst") > 0 && (
								<div className="flex justify-between">
									<span>GST for your BAS</span>
									<span>{fmt(k("gst"))}</span>
								</div>
							)}
							{k("tax") > 0 && (
								<div className="flex justify-between">
									<span>Income tax</span>
									<span>{fmt(k("tax"))}</span>
								</div>
							)}
							{k("super") > 0 && (
								<div className="flex justify-between">
									<span>Your own super</span>
									<span>{fmt(k("super"))}</span>
								</div>
							)}
						</div>
					)}
					<Button disabled={!todo.length} onClick={A.transferAll}>
						Mark all as transferred
					</Button>
				</CardContent>
			</Card>
			<Card>
				<CardHeader>
					<CardTitle>Waiting</CardTitle>
				</CardHeader>
				<CardContent>
					{todo.length ? (
						todo.map((b) => <Item key={b.id} b={b} done={false} onTick={() => A.transfer(b.id, true)} />)
					) : (
						<p className="p-4 text-center text-muted-foreground">
							Nothing waiting. When you reconcile a payment on the{" "}
							<Link href="/bank" className="text-primary underline">
								Bank
							</Link>{" "}
							tab, its set-aside appears here. Set your percentages in{" "}
							<Link href="/settings" className="text-primary underline">
								Settings
							</Link>
							.
						</p>
					)}
				</CardContent>
			</Card>
			{done.length > 0 && (
				<Card>
					<CardHeader>
						<CardTitle>Recently transferred</CardTitle>
					</CardHeader>
					<CardContent>
						<p className="pb-1 text-xs text-muted-foreground">Untick to move one back to Waiting.</p>
						{done.map((b) => (
							<Item key={b.id} b={b} done onTick={() => A.transfer(b.id, false)} />
						))}
					</CardContent>
				</Card>
			)}
		</Page>
	);
}
