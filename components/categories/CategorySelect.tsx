"use client";

import { NativeSelect } from "@/components/ui/native-select";

import { useLedger } from "@/lib/ledger";
import { cn } from "@/lib/utils";

// Pick an expense category. With a suggestion, the empty choice reads "Same as last time: X" and that is what gets used.
export function CategorySelect({
	value,
	onChangeAction,
	suggestion,
	compact,
}: {
	value: string;
	onChangeAction: (v: string) => void;
	suggestion?: number;
	compact?: boolean;
}) {
	const { S } = useLedger();
	const cats = S.categories
		.filter((c) => !c.archived || String(c.id) === value)
		.sort((a, b) => a.name.localeCompare(b.name));
	const sug = S.categories.find((c) => c.id === suggestion);
	return (
		<NativeSelect
			aria-label="Category"
			value={value}
			onChange={(e) => onChangeAction(e.target.value)}
			className={cn("cursor-pointer", compact && "h-8 w-48 text-xs")}
		>
			<option value="">{sug ? `Same as last time: ${sug.name}` : "Uncategorised"}</option>
			{cats.map((c) => (
				<option key={c.id} value={c.id}>
					{c.name}
					{c.archived ? " (archived)" : ""}
				</option>
			))}
		</NativeSelect>
	);
}
