import type { ReactNode } from "react";

export const StatGrid = ({ children }: { children: ReactNode }) => (
	<div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3">{children}</div>
);
