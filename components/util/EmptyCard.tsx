import type { ReactNode } from "react";

export const EmptyCard = ({ children }: { children: ReactNode }) => (
	<div className="p-4 text-center text-muted-foreground">{children}</div>
);
