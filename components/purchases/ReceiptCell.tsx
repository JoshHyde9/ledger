import type { ChangeEvent, } from "react";
import type { Tx } from "@/lib/types";

import { useState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";

import { useDialog } from "@/components/DialogProvider";

import { useLedger } from "@/lib/ledger";
import { ACCEPT, checkFile } from "@/lib/receipts";
import { cn } from "@/lib/utils";

export const ReceiptCell = ({ purchase }: { purchase: Tx }) => {
	const { A } = useLedger();
	const dialog = useDialog();

	const [error, setError] = useState("");
	const [isUploading, setIsUploading] = useState(false);

	const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];

		e.target.value = "";

		if (!file) return;

		const fileError = checkFile(file);

		if (fileError) {
			setError(fileError);
		}

		setError("");
		setIsUploading(true);
		await A.uploadReceipt(purchase.id, file);
		setIsUploading(false);
	};

	return (
		<div className="space-y-1">
			{purchase.receipts?.map((receipt) => (
				<div key={receipt.id} className="flex items-center gap-1 text-sm">
					<a
						href={`/api/receipts/${receipt.id}`}
						target="_blank"
						rel="noreferrer"
						className="max-w-40 truncate text-primary hover:underline"
					>
						{receipt.name}
					</a>
					<Button
						variant="ghost"
						size="sm"
						aria-label={`Remove ${receipt.name}`}
						onClick={async () => {
							const ok = await dialog({
								title: "Remove this receipt?",
								description: "You need to keep business records for at least 5 years.",
								confirmLabel: "Remove receipt",
								destructive: true,
							});

							if (ok) A.deleteReceipt(receipt.id);
						}}
					>
						✕
					</Button>
				</div>
			))}
			<label className={cn(buttonVariants({ variant: "outline", size: "sm" }), "cursor-pointer")}>
				{isUploading ? "Uploading…" : purchase.receipts?.length ? "Add another" : "Add receipt"}
				<input type="file" hidden accept={ACCEPT} onChange={handleFileChange} />
			</label>
			{error && <div className="text-xs text-destructive">{error}</div>}
		</div>
	);
};
