"use client";
import type { ChangeEvent, } from "react";

import { ShoppingCartIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { CategorySelect } from "@/components/categories/CategorySelect";
import { FormDatePicker } from "@/components/form/FormDatePicker";
import { ReceiptDropzone } from "@/components/form/ReceiptDropzone";

import { suggestCategory } from "@/lib/categories";
import { addDays, fmt, today, useLedger } from "@/lib/ledger";
import { checkFile } from "@/lib/receipts";

export function PurchaseForm() {
	const { S, A } = useLedger();
	const emptyForm = () => ({
		party: "",
		desc: "",
		date: today(),
		due: addDays(14),
		amt: "",
		gst: true,
		category: "",
	});

	const [form, setForm] = useState(emptyForm);
	const [file, setFile] = useState<File | null>(null);
	const [error, setError] = useState("");

	const updateField = (field: "party" | "desc" | "date" | "due" | "amt") => (event: ChangeEvent<HTMLInputElement>) =>
		setForm({ ...form, [field]: event.target.value });

	const suggestedCategory = suggestCategory(S.tx, S.categories, form.party);

	const resetForm = () => {
		setForm(emptyForm());
		setFile(null);
		setError("");
	};

	const handleSubmit = () => {
		const amount = parseFloat(form.amt);
		if (!form.party.trim() || !(amount > 0) || !form.date) {
			setError("Please enter a supplier, date and amount.");
			return;
		}
		const fileError = file ? checkFile(file) : "";
		if (fileError) {
			setError(fileError);
			return;
		}
		A.addPurchase(
			{
				type: "bill",
				party: form.party.trim(),
				desc: form.desc,
				date: form.date.replace(/\s/g, ""),
				due: form.due.replace(/\s/g, ""),
				amt: amount,
				gst: form.gst,
				categoryId: form.category ? Number(form.category) : suggestedCategory,
			},
			file ?? undefined,
		);
		resetForm();
	};

	return (
		<Card>
			<CardHeader>
				<div className="flex items-center gap-2">
					<ShoppingCartIcon className="size-4 text-muted-foreground " />
					<CardTitle>New Purchase</CardTitle>
				</div>
      </CardHeader>

			<CardContent className="grid grid-cols-1 gap-6 p-6 pt-0 md:grid-cols-2">
				<Field className="gap-1.5">
					<Label>Supplier</Label>
					<Input value={form.party} onChange={updateField("party")} placeholder="e.g. Acme Supplies" />
				</Field>

        <Field className="gap-1.5">
					<Label>Description</Label>
					<Input value={form.desc} onChange={updateField("desc")} placeholder="e.g. Office Supplies" />
				</Field>

        <Field className="gap-1.5 md:pr-2 md:w-1/2 md:col-span-2">
					<Label>Category</Label>
					<CategorySelect
						value={form.category}
						onChangeAction={(value) => setForm({ ...form, category: value })}
						suggestion={suggestedCategory}
					/>
				</Field>

        <Field className="gap-1.5">
					<Label>Issue date</Label>
					<FormDatePicker
						value={form.date}
						onChange={(date) => setForm({ ...form, date })}
						placeholder="Select issue date"
					/>
				</Field>

        <Field className="gap-1.5">
					<Label>Due date</Label>
					<FormDatePicker
						value={form.due}
						onChange={(due) => setForm({ ...form, due })}
						placeholder="Select due date"
					/>
				</Field>

				<div className="space-y-3">
					<Field className="gap-1.5">
						<Label>Total (AUD)</Label>
						<div className="flex">
							<div className="flex items-center rounded-l-md border border-r-0 bg-muted px-4 text-sm">$</div>

							<Input
								type="number"
								step="0.01"
								min="0"
								placeholder="0.00"
								className="rounded-l-none"
								value={form.amt}
								onChange={updateField("amt")}
							/>
						</div>
					</Field>

					<div className="flex items-center space-x-2">
						<Checkbox
							className="cursor-pointer"
							checked={form.gst}
							onCheckedChange={(checked) => setForm({ ...form, gst: checked === true })}
						/>

            <Label className="cursor-pointer text-sm font-normal" onClick={() => setForm({ ...form, gst: !form.gst })}>
							Include 10% GST
						</Label>
					</div>

					{form.gst && (
						<div className="space-y-2 rounded-md bg-muted/50 p-3 text-sm">
							<div className="flex justify-between text-muted-foreground">
								<span>Subtotal</span>
								<span>{fmt(Number(form.amt) / 1.1)}</span>
							</div>

							<div className="flex justify-between text-muted-foreground">
								<span>GST (10%)</span>
								<span>{fmt(Number(form.amt) / 11)}</span>
							</div>

							<div className="flex justify-between border-t pt-2 font-semibold">
								<span>Total</span>
								<span>{fmt(Number(form.amt))}</span>
							</div>
						</div>
					)}
				</div>

				<Field className="gap-1.5 flex flex-col space-y-2 items-center">
					<Label>Receipt or tax invoice (optional)</Label>
					<ReceiptDropzone file={file} onChangeAction={setFile} />
				</Field>
			</CardContent>

			{error && <p className="px-6 text-sm text-destructive">{error}</p>}

			<CardFooter className="flex justify-end gap-3 border-t p-6">
				<Button type="button" variant="outline" onClick={resetForm}>
					Cancel
				</Button>

				<Button type="submit" onClick={handleSubmit}>
					Add Purchase
				</Button>
			</CardFooter>
		</Card>
	);
}
