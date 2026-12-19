"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { LedgerProvider, useLedger } from "@/lib/ledger";
import { cn } from "@/lib/utils";

const links = [
	["dashboard", "Dashboard"],
	["sales", "Sales"],
	["purchases", "Purchases"],
	["bank", "Bank"],
	["reports", "Reports"],
	["transfers", "Transfers"],
	["settings", "Settings"],
];

function Inner({ children }: { children: ReactNode }) {
	const p = usePathname(),
		{ ready, error } = useLedger();
	return (
		<>
			<header className="print:hidden flex items-center gap-5 overflow-x-auto bg-[#1c3556] px-4 text-white dark:bg-[#0b2038]">
				<b className="py-3.5 text-lg whitespace-nowrap">
					Ledger<span className="text-primary">.</span>
				</b>
				<nav className="flex gap-0.5">
					{links.map(([h, l]) => (
						<Link
							key={h}
							href={`/${h}`}
							className={cn(
								"border-b-[3px] border-transparent px-3.5 py-4 text-sm whitespace-nowrap text-slate-300 transition-colors hover:text-white",
								(p === `/${h}` ||
									(h === "sales" && p.startsWith("/invoices")) ||
									(h === "purchases" && p.startsWith("/purchases/"))) &&
									"border-primary text-white",
							)}
						>
							{l}
						</Link>
					))}
				</nav>
			</header>
			<main className="mx-auto max-w-5xl px-4 pt-5 pb-16 print:p-0">
				{error && (
					<div className="mb-4 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
						{error}
					</div>
				)}
				{ready ? children : null}
			</main>
		</>
	);
}
export default function Shell({ children }: { children: ReactNode }) {
	return (
		<LedgerProvider>
			<Inner>{children}</Inner>
		</LedgerProvider>
	);
}
