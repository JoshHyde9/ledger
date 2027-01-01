import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export const SummaryRow = ({ label, value, bold, valueClassName }: {
	label: ReactNode;
	value?: ReactNode;
	bold?: boolean;
	valueClassName?: string;
}) => (
	<div className={cn("flex justify-between gap-3 border-b py-1.5 last:border-0", bold && "font-semibold")}>
		<span>{label}</span>
		<span className={valueClassName}>{value}</span>
	</div>
);
