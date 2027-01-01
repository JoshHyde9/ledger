import { redirect } from "next/navigation";

import { BASView } from "@/components/views/BASView";

import { getSettings } from "@/db/queries";

export const dynamic = "force-dynamic";

export default async function BASPage() {
	const settings = await getSettings();

	if (!settings.gstRegistered) {
	 redirect("/dashboard");
	}

	return (
		<main className="container mx-auto max-w-7xl px-4 py-8">
			<BASView />
		</main>
	);
}
