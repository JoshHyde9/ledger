import type { ReactNode } from "react";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export const Page = ({ title, children }: { title: string; children: ReactNode }) => (
	<div className="space-y-4">
		<h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
		{children}
	</div>
);
export const Field = ({ l, children, className }: { l: ReactNode; children: ReactNode; className?: string }) => (
	<div className={className ?? "grid gap-1.5"}>
		<Label>{l}</Label>
		{children}
	</div>
);
export const FormGrid = ({ children }: { children: ReactNode }) => (
	<div className="grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] items-end gap-3">{children}</div>
);

export const Grid = ({ children }: { children: ReactNode }) => (
	<div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3">{children}</div>
);

export const Row = ({ a, b, bold, cls }: { a: ReactNode; b?: ReactNode; bold?: boolean; cls?: string }) => (
	<div className={cn("flex justify-between gap-3 border-b py-1.5 last:border-0", bold && "font-semibold")}>
		<span>{a}</span>
		<span className={cls}>{b}</span>
	</div>
);
