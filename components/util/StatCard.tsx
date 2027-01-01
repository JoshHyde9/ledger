import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import { Card, CardContent } from "../ui/card";

export const StatCard = ({
	label,
	value,
	cls,
	sub,
	subCls,
}: {
	label: string;
	value: ReactNode;
	cls?: string;
	sub?: ReactNode;
	subCls?: string;
}) => (
	<Card className="gap-1 py-4">
		<CardContent>
			<div className="text-sm text-muted-foreground">{label}</div>
			<div className={cn("text-2xl font-semibold", cls)}>{value}</div>
			{sub && <div className={cn("text-sm text-muted-foreground", subCls)}>{sub}</div>}
		</CardContent>
	</Card>
);
