"use client";

import { useState } from "react";

import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Label } from "@/components/ui/label";

import { FormDatePicker } from "@/components/form/FormDatePicker";

import { periods } from "@/lib/ledger";

type Mode = "all" | "fy" | "last" | "custom";
const dmy = (s: string) => s.split("-").reverse().join("/");

// Downloads a ZIP of your records: CSVs, invoice PDFs, receipts and one evidence PDF per purchase
export function ExportCard() {
	const fyStart = periods().fy[1],
		y = Number(fyStart.slice(0, 4));
	const opts: Record<Exclude<Mode, "custom">, [string, string, string]> = {
		all: ["All records", "", ""],
		fy: [`This financial year (${dmy(fyStart)} to 30/06/${y + 1})`, fyStart, `${y + 1}-06-30`],
		last: [`Last financial year (01/07/${y - 1} to 30/06/${y})`, `${y - 1}-07-01`, `${y}-06-30`],
	};
	const [mode, setMode] = useState<Mode>("fy"),
		[from, setFrom] = useState(""),
		[to, setTo] = useState("");
	const [f, t] = mode === "custom" ? [from, to] : [opts[mode][1], opts[mode][2]];
	const bad = mode === "custom" && (!from || !to || from > to);
	const href =
		"/api/export" +
		(f || t ? "?" + new URLSearchParams({ ...(f ? { from: f } : {}), ...(t ? { to: t } : {}) }).toString() : "");
	return (
		<Card>
			<CardHeader>
				<CardTitle>Export your records</CardTitle>
			</CardHeader>
			<CardContent className="space-y-4">
				<p className="text-sm text-muted-foreground">
					A ZIP with your sales and purchases as spreadsheets, a PDF of each invoice, your original receipts, and one
					evidence page per purchase that puts the purchase, its bank statement line and its receipt together. Good for
					your accountant, and for keeping a copy away from this computer.
				</p>
        <Field className="gap-1.5">
          <Label>Period</Label>
					<select
						className="h-9 w-full max-w-md rounded-md border border-input bg-transparent px-3 text-sm [&>option]:bg-background [&>option]:text-foreground"
						value={mode}
						onChange={(e) => setMode(e.target.value as Mode)}
					>
						{(Object.keys(opts) as (keyof typeof opts)[]).map((k) => (
							<option key={k} value={k}>
								{opts[k][0]}
							</option>
						))}
						<option value="custom">Choose dates…</option>
					</select>
				</Field>
				{mode === "custom" && (
					<div className="flex flex-wrap gap-3">
            <Field className="gap-1.5">
              <Label>From</Label>
							<FormDatePicker value={from} onChange={(e) => setFrom(e)} />
						</Field>
            <Field className="gap-1.5">
              <Label>To</Label>
							<FormDatePicker value={to} onChange={(e) => setTo(e)} />
						</Field>
					</div>
				)}
				{bad && <p className="text-sm text-destructive">Choose a start date that is not after the end date.</p>}
				<div className="flex flex-wrap items-center gap-3">
					<a
						href={bad ? undefined : href}
						aria-disabled={bad}
						className={buttonVariants() + (bad ? " pointer-events-none opacity-50" : "")}
					>
						Download ZIP
					</a>
					<span className="text-xs text-muted-foreground">
						With lots of receipts this can take a minute. Store the file somewhere safe.
					</span>
				</div>
			</CardContent>
		</Card>
	);
}
