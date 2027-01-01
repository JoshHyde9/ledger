import { Input } from "@/components/ui/input";

import { fmt } from "@/lib/money";

interface BASLabelRowProps {
	code: string;
	label: string;
	description?: string;
	amount: number;
	editable?: boolean;
	onChange?: (value: number) => void;
}

export function BASLabelRow({ code, label, description, amount, editable = false, onChange }: BASLabelRowProps) {
	return (
		<div className="flex items-center justify-between gap-4 border-b py-3 last:border-0">
			<div className="min-w-0">
				<div className="flex items-center gap-2">
					<span className="rounded bg-muted px-2 py-1 text-xs font-semibold">{code}</span>
					<span className="text-sm font-medium">{label}</span>
				</div>
				{description && <p className="mt-1 text-xs text-muted-foreground">{description}</p>}
			</div>

			{editable ? (
				<Input
					type="number"
					min="0"
					step="0.01"
					value={amount}
					onChange={(e) => onChange?.(Math.max(0, Number(e.target.value) || 0))}
					className="w-32 text-right tabular-nums"
				/>
			) : (
				<span className="whitespace-nowrap text-sm font-semibold tabular-nums">{fmt(amount)}</span>
			)}
		</div>
	);
}
