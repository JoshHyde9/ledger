import Link from "next/link";

import { Card, CardContent } from "@/components/ui/card";

export function ClaimGuide() {
	return (
		<Card className="border-primary/40 bg-primary/5">
			<CardContent className="space-y-2 text-sm">
				<div className="font-semibold">What you need to claim a purchase</div>
				<ol className="list-decimal space-y-1 pl-5">
					<li>
						<b>The receipt or tax invoice.</b> A clear photo or PDF is fine. For GST credits you need a tax invoice on
						purchases over $82.50.
					</li>

          <li>
						<b>The bank statement line</b> showing you paid it. Ledger links it when you reconcile the payment on the{" "}
						<Link href="/bank" className="text-primary underline">
							Bank
						</Link>{" "}
						tab.
					</li>
				</ol>

        <p className="text-muted-foreground">
					Keep your records for at least 5 years. Keep business and private spending separate. See the ATO’s{" "}
					<a
						className="text-primary underline"
						target="_blank"
						rel="noreferrer"
						href="https://www.ato.gov.au/businesses-and-organisations/preparing-lodging-and-paying/record-keeping-for-business/detailed-business-record-keeping-requirements/running-your-business-records/banking-records"
					>
						banking records guide
					</a>
					. This is a general guide, so check your records with your tax agent.
				</p>
			</CardContent>
		</Card>
	);
}
