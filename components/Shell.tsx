"use client";

import type { ReactNode } from "react";

import { LedgerProvider, useLedger } from "@/lib/ledger";

import { DialogProvider } from "./DialogProvider";
import { MainNav } from "./navigation/MainNav";

function Inner({ children }: { children: ReactNode }) {
	const { ready, error, settings } = useLedger();
	return (
		<>
			<MainNav gstRegistered={settings.gstRegistered} />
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
			<DialogProvider>
				<Inner>{children}</Inner>
			</DialogProvider>
		</LedgerProvider>
	);
}
