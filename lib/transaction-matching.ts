import type { Tx } from "@/lib/types";

type Match = {
	t: Tx;
	score: number;
};

export const findTransactionMatches = (transactions: Tx[], amount: number, description: string) => {
	const type = amount > 0 ? "inv" : "bill";
	const absAmount = Math.abs(amount);

	const keywords = description
		.toLowerCase()
		.split(/\W+/)
		.filter((word) => word.length > 2);

	const matches: Match[] = transactions
		.filter((t) => t.type === type && !t.paid)
		.map((t) => ({
			t,
			score:
				(Math.abs(t.amt - absAmount) < 0.005 ? 2 : 0) +
				(keywords.some((word) => t.party.toLowerCase().includes(word)) ? 1 : 0),
		}))
		.sort((a, b) => b.score - a.score || Math.abs(a.t.amt - absAmount) - Math.abs(b.t.amt - absAmount));

	const defaultId = matches.length && matches[0].score >= 2 ? String(matches[0].t.id) : "";

	return { matches, defaultId };
};
