"use client";

import type { ChangeEvent, } from "react";
import type { LegacyData, Settings } from "@/lib/types";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import { CategoriesCard } from "@/components/categories/CategoriesCard";
import { FormGrid } from "@/components/util/FormGrid";
import { Page } from "@/components/util/Page";

import { fmt, useLedger, validAbn } from "@/lib/ledger";
import { estimateTax } from "@/lib/tax";

export function SettingsView() {
	const { S, A, settings: s, setSettings } = useLedger();
	const [profit, setProfit] = useState("");
	const p = parseFloat(profit.replace(/,/g, "")) || 0,
		est = estimateTax(p),
		pct = p > 0 ? Math.round((est / p) * 1000) / 10 : 0;
	// Data saved in this browser by the pre-database version, offered for one-time import
	const [legacy, setLegacy] = useState<LegacyData | null>(null);
	useEffect(() => {
		try {
			const d = JSON.parse(localStorage.getItem("ledger-v1") || "null");
			if (d && (d.tx?.length || d.bank?.length))
				setLegacy({
					tx: d.tx || [],
					bank: d.bank || [],
					settings: JSON.parse(localStorage.getItem("ledger-settings-v1") || "null") || undefined,
				});
		} catch (e) {}
	}, []);
	const set = (k: keyof Settings) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
		setSettings({ ...s, [k]: e.target.value });
	const abnBad = s.abn.trim() !== "" && !validAbn(s.abn);
	return (
		<Page title="Business settings">
			<Card>
				<CardHeader>
					<CardTitle>Your business</CardTitle>
				</CardHeader>
				<CardContent className="space-y-4">
					<FormGrid>
            <Field className="gap-1.5">
              <Label>Business name</Label>
							<Input value={s.name} onChange={set("name")} />
						</Field>
            <Field className="gap-1.5">
              <Label>ABN</Label>
							<Input
								value={s.abn}
								onChange={set("abn")}
								inputMode="numeric"
								placeholder="11 digits"
								aria-invalid={abnBad}
							/>
							{abnBad && <span className="text-xs text-destructive">That doesn’t look like a valid ABN.</span>}
						</Field>
            <Field className="gap-1.5">
              <Label>Email</Label>
							<Input type="email" value={s.email} onChange={set("email")} />
						</Field>
            <Field className="gap-1.5">
              <Label>Phone</Label>
							<Input value={s.phone} onChange={set("phone")} />
						</Field>
					</FormGrid>
          <Field className="gap-1.5">
            <Label>Address</Label>
						<Textarea rows={2} value={s.address} onChange={set("address")} />
					</Field>
					<Label className="font-normal">
						<Checkbox
							checked={s.gstRegistered}
							onCheckedChange={(v) => setSettings({ ...s, gstRegistered: v === true })}
						/>{" "}
						Registered for GST (invoices are headed “Tax invoice” and show GST)
					</Label>
				</CardContent>
			</Card>
			<Card>
				<CardHeader>
					<CardTitle>Invoice footer</CardTitle>
				</CardHeader>
				<CardContent className="space-y-4">
          <Field className="gap-1.5">
            <Label>Payment details (account name, BSB, account number)</Label>
						<Textarea rows={3} value={s.bank} onChange={set("bank")} />
					</Field>
          <Field className="Payment details (account name, BSB, account number)">
            <Label>Notes / payment terms</Label>
						<Textarea rows={2} value={s.notes} onChange={set("notes")} />
					</Field>
					<p className="text-sm text-muted-foreground">Saved automatically.</p>
				</CardContent>
			</Card>
			<CategoriesCard />
			<Card>
				<CardHeader>
					<CardTitle>Set-aside rates</CardTitle>
				</CardHeader>
				<CardContent className="space-y-4">
					<p className="text-sm text-muted-foreground">
						When you reconcile a payment, Ledger shows how much to move to your tax account. Percentages apply to the
						payment excluding GST. If you’re registered, GST is shown separately.
					</p>
					<FormGrid>
            <Field className="gap-1.5">
              <Label>Income tax set-aside (% of income)</Label>
							<Pct value={s.taxRate} onChange={(v) => setSettings({ ...s, taxRate: v })} />
						</Field>
            <Field className="gap-1.5">
              <Label>Your own super set-aside (% of income)</Label>
							<Pct value={s.superRate} onChange={(v) => setSettings({ ...s, superRate: v })} />
						</Field>
					</FormGrid>
					<div className="space-y-2 rounded-md border p-3">
            <Field className="gap-1.5">
              <Label>Not sure? Enter your expected annual profit (ex GST)</Label>
							<Input
								inputMode="decimal"
								value={profit}
								onChange={(e) => setProfit(e.target.value)}
								placeholder="e.g. 80000"
							/>
						</Field>
						{est > 0 && (
							<p className="text-sm">
								Estimated 2026-27 income tax plus Medicare levy: {fmt(est)}, about {pct}% of profit.{" "}
								<Button size="sm" variant="outline" onClick={() => setSettings({ ...s, taxRate: pct })}>
									Use {pct}%
								</Button>
							</p>
						)}
						<p className="text-xs text-muted-foreground">
							Uses the 2026-27 resident rates plus the 2% Medicare levy and ignores offsets and deductions, so treat it
							as a guide and check it with your tax agent.
						</p>
					</div>
				</CardContent>
			</Card>
			{legacy && !S.tx.length && !S.bank.length && (
				<Card>
					<CardHeader>
						<CardTitle>Import existing data</CardTitle>
					</CardHeader>
					<CardContent className="space-y-3">
						<p className="text-sm text-muted-foreground">
							Found {legacy.tx.length} transactions and {legacy.bank.length} bank lines saved in this browser from
							before the database. Import them once.
						</p>
						<Button
							onClick={async () => {
								if (await A.importLegacy(legacy)) {
									localStorage.removeItem("ledger-v1");
									localStorage.removeItem("ledger-settings-v1");
									setLegacy(null);
								}
							}}
						>
							Import into database
						</Button>
					</CardContent>
				</Card>
			)}
		</Page>
	);
}

// Percentage input that lets you type freely (including a trailing decimal point)
function Pct({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const [txt, setTxt] = useState(String(value));

	useEffect(() => {
		if ((parseFloat(txt) || 0) !== value) setTxt(String(value));
  }, [value, txt]);

	return (
		<Input
			inputMode="decimal"
			value={txt}
			onChange={(e) => {
				setTxt(e.target.value);
				const v = parseFloat(e.target.value);
				onChange(Number.isFinite(v) ? Math.min(Math.max(v, 0), 100) : 0);
			}}
		/>
	);
}
