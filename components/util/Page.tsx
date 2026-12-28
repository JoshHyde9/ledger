import type { ReactNode } from "react";

export const Page = ({ title, children }: { title: string; children: ReactNode }) => (
	<div className="space-y-4">
		<h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
		{children}
	</div>
);
