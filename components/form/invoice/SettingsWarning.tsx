import type { Settings } from "@/lib/types";

import Link from "next/link";

import { validAbn } from "@/lib/ledger";

// Points out business details that are missing from Settings
export const SettingsWarning = ({ isTaxInvoice, settings }: { isTaxInvoice: boolean; settings: Settings }) => {
	const missing = isTaxInvoice ? !validAbn(settings.abn) : !settings.name;
	if (!missing) return null;

	const settingsLink = (
		<Link href="/settings" className="underline">
			Settings
		</Link>
	);

	return (
		<p className="text-sm text-amber-700 dark:text-amber-400">
			{isTaxInvoice ? (
				<>A tax invoice needs your business name and a valid ABN. Add them in {settingsLink}.</>
			) : (
				<>Add your business name in {settingsLink} so it appears on invoices.</>
			)}
		</p>
	);
};
