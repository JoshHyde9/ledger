"use client";

import type { DragEvent, } from "react";

import { UploadCloud } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { parseBank } from "@/lib/bank";
import { useLedger } from "@/lib/ledger";
import { cn } from "@/lib/utils";

const hasFiles = (types: readonly string[]) => types.includes("Files");

export const ImportDropzone = () => {
	const { S, A } = useLedger();
	const ref = useRef<HTMLInputElement>(null);
	const [over, setOver] = useState(false);
	const [msg, setMsg] = useState<{ text: string; error?: boolean } | null>(null);

	// Stop a file dropped outside the zone from opening in the browser
	useEffect(() => {
		const block = (e: globalThis.DragEvent) => {
			// Check if drop has already been handled
			if (e.defaultPrevented || !e.dataTransfer || !hasFiles(e.dataTransfer.types)) return;

			e.preventDefault();
			e.dataTransfer.dropEffect = "none";
		};
		window.addEventListener("dragover", block);
		window.addEventListener("drop", block);

		return () => {
			window.removeEventListener("dragover", block);
			window.removeEventListener("drop", block);
		};
	}, []);

	const fail = (text: string) => setMsg({ text, error: true });

	const importFile = async (files: FileList | null) => {
		if (!files?.length) return;
		if (files.length > 1) return fail("Add one statement at a time.");

		const file = files[0];

		if (!/\.csv$/i.test(file.name) && file.type !== "text/csv") {
			return fail(`${file.name} isn't a CSV file.`);
		}

    const r = new FileReader();

		r.onload = () => {
			const out = parseBank(String(r.result), S.bank);
      if (out.error) return fail(out.error);

			A.addBank(out.lines);
			setMsg({
				text: `${file.name}: ${out.lines.length} lines imported${out.dup ? `, ${out.dup} duplicates skipped` : ""}.`,
			});
		};
		r.onerror = () => fail(`Couldn't read ${file.name}. Try adding it again.`);
		r.readAsText(file);
	};

	const drag = (e: DragEvent) => {
    if (!hasFiles(e.dataTransfer.types)) return;

		e.preventDefault();
		e.dataTransfer.dropEffect = "copy";
		setOver(true);
	};

	return (
		<Card>
			<CardHeader>
				<CardTitle>Import a bank statement</CardTitle>
			</CardHeader>
			<CardContent className="space-y-3">
				<button
					type="button"
					onClick={() => ref.current?.click()}
					onDragEnter={drag}
					onDragOver={drag}
					onDragLeave={(e) => {
						// Ignore moves between the zone's own children.
						if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false);
					}}
					onDrop={(e) => {
						e.preventDefault();
						setOver(false);
						importFile(e.dataTransfer.files);
					}}
					className={cn(
						"flex min-h-30 w-full cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed p-6 text-center transition-colors hover:bg-muted/50",
						over && "border-primary bg-primary/5",
					)}
				>
					<UploadCloud aria-hidden className="mb-2 size-8 text-muted-foreground" />
					<span className="text-sm font-medium">Click to upload or drag and drop</span>
					<span className="mt-1 text-xs text-muted-foreground">CSV bank statement</span>
				</button>
				<input
					type="file"
					ref={ref}
					accept=".csv,text/csv"
					className="hidden"
					onChange={(e) => {
						importFile(e.target.files);
						e.target.value = ""; // lets the same file be chosen again
					}}
				/>
				<p className="text-sm text-muted-foreground">
					Download a CSV from your online banking. Supported: a header row (Date, Description, Amount, or Debit/Credit
					columns) or the headerless Date, Amount, Description layout. Dates are read as day/month/year.
				</p>
				<p role="status" className={cn("text-xs", msg?.error ? "text-destructive" : "font-medium")}>
					{msg?.text}
				</p>
			</CardContent>
		</Card>
	);
};
