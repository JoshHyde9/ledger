import type { ReactNode } from "react";

export const FormGrid = ({ children }: { children: ReactNode }) => (
	<div className="grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] items-end gap-3">{children}</div>
);
