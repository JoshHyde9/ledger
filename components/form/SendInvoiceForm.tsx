"use client";

import type { SendResult, Tx } from "@/lib/types";

import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import { defaultEmail } from "@/lib/invoice-email";
import { useLedger } from "@/lib/ledger";

// Emails one invoice (with its PDF attached) to one address
export function SendInvoiceForm({ tx, onCloseAction }: { tx: Tx; onCloseAction: () => void }) {
	const { A, settings } = useLedger();
	const init = defaultEmail(tx, settings);
	const [to, setTo] = useState(tx.customer?.email ?? ""),
		[subject, setSubject] = useState(init.subject),
		[message, setMessage] = useState(init.body);
	const [copy, setCopy] = useState(false),
		[busy, setBusy] = useState(false),
		[res, setRes] = useState<SendResult | null>(null);
	const sent = tx.emails?.filter((e) => e.ok) ?? [],
		last = sent[sent.length - 1];
	const send = async () => {
		setBusy(true);
		setRes(null);
		setRes(await A.sendInvoice(tx.id, { to, subject, message, copyMe: copy && !!settings.email }));
		setBusy(false);
	};
	return (
		<Card>
			<CardHeader>
				<CardTitle>Email {tx.ref}</CardTitle>
			</CardHeader>
			<CardContent className="space-y-4">
				{last && (
					<p className="text-sm text-amber-700 dark:text-amber-400">
						Already emailed to {last.to} on {new Date(last.sentAt).toLocaleDateString("en-AU")}. Sending again sends
						another copy.
					</p>
				)}
        <Field className="gap-1.5">
          <Label>To</Label>
					<Input type="email" value={to} onChange={(e) => setTo(e.target.value)} placeholder="customer@example.com" />
				</Field>
        <Field className="gap-1.5">
          <Label>Subject</Label>
					<Input value={subject} onChange={(e) => setSubject(e.target.value)} />
				</Field>
        <Field className="gap-1.5">
          <Label>Message</Label>
					<Textarea rows={9} value={message} onChange={(e) => setMessage(e.target.value)} />
				</Field>
				<div className="space-y-1">
					<Label className="font-normal">
						<Checkbox
							checked={copy && !!settings.email}
							disabled={!settings.email}
							onCheckedChange={(v) => setCopy(v === true)}
						/>{" "}
						Send me a copy{settings.email ? ` (${settings.email})` : ""}
					</Label>
					{!settings.email && (
						<p className="text-xs text-muted-foreground">
							Add your email in{" "}
							<Link href="/settings" className="text-primary underline">
								Settings
							</Link>{" "}
							to get a copy. It is also the address customers’ replies go to.
						</p>
					)}
				</div>
				<p className="text-sm text-muted-foreground">
					Attached: {tx.ref}.pdf ·{" "}
					<a
						href={`/api/invoices/${tx.id}/pdf`}
						target="_blank"
						rel="noreferrer"
						className="text-primary underline"
					>
						preview
					</a>
				</p>
				{res &&
					(res.ok ? (
						<p className="text-sm text-emerald-700 dark:text-emerald-400">Sent to {to.trim()}.</p>
					) : (
						<p className="text-sm text-destructive">Couldn’t send: {res.error}</p>
					))}
				<div className="flex gap-2">
					{!res?.ok && (
						<Button onClick={send} disabled={busy}>
							{busy ? "Sending…" : "Send email"}
						</Button>
					)}
					<Button variant="outline" onClick={onCloseAction}>
						{res?.ok ? "Close" : "Cancel"}
					</Button>
				</div>
			</CardContent>
		</Card>
	);
}
