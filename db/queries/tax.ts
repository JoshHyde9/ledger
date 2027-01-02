import type { TaxTransaction } from "@/lib/tax/types";
import type { Category } from "@/lib/types";

import { and, asc, count, eq, gte, inArray, lt } from "drizzle-orm";

import { toCategory, toTx } from "@/db/queries";
import { bankLines, categories, receipts, taxYearChecklist, taxYearReviews, transactions } from "@/db/schema";

import { db } from "@/db";

export type TaxDashboardRecords = {
	transactions: TaxTransaction[];
	categories: Category[];
	openBankLines: number;
	review: typeof taxYearReviews.$inferSelect | null;
	checklist: (typeof taxYearChecklist.$inferSelect)[];
};

export const getTaxDashboardRecords = async (financialYear: number): Promise<TaxDashboardRecords> => {
	const start = `${financialYear}-07-01`;
	const endExclusive = `${financialYear + 1}-07-01`;

	const [tx, cats, bank, reviewRows] = await Promise.all([
		db
			.select()
			.from(transactions)
			.where(and(gte(transactions.date, start), lt(transactions.date, endExclusive)))
			.orderBy(asc(transactions.date), asc(transactions.id)),

		db.select().from(categories).orderBy(asc(categories.name)),

		db
			.select({ total: count() })
			.from(bankLines)
			.where(and(gte(bankLines.date, start), lt(bankLines.date, endExclusive), eq(bankLines.status, "open"))),

		db.select().from(taxYearReviews).where(eq(taxYearReviews.financialYear, financialYear)).limit(1),
	]);

	const categoryList = cats.map(toCategory);

	const categoryById = new Map(categoryList.map((category) => [category.id, category]));

	const receiptRows = tx.length
		? await db
				.select({
					id: receipts.id,
					txId: receipts.txId,
					name: receipts.name,
					size: receipts.size,
				})
				.from(receipts)
				.where(
					inArray(
						receipts.txId,
						tx.map((row) => row.id),
					),
				)
		: [];

	const receiptsByTx = new Map<number, { id: number; name: string; size: number }[]>();

	for (const receipt of receiptRows) {
		receiptsByTx.set(receipt.txId, [
			...(receiptsByTx.get(receipt.txId) ?? []),
			{
				id: receipt.id,
				name: receipt.name,
				size: receipt.size,
			},
		]);
	}

	const taxTransactions: TaxTransaction[] = tx.map((row) => {
		const transaction = toTx(row);

		return {
			...transaction,
			receipts: receiptsByTx.get(row.id),
			category: row.categoryId != null ? categoryById.get(row.categoryId) : undefined,
		};
	});

	const review = reviewRows[0] ?? null;

	const checklist = review
		? await db
				.select()
				.from(taxYearChecklist)
				.where(eq(taxYearChecklist.reviewId, review.id))
				.orderBy(asc(taxYearChecklist.sortOrder), asc(taxYearChecklist.id))
		: [];

	return {
		transactions: taxTransactions,
		categories: categoryList,
		openBankLines: bank[0]?.total ?? 0,
		review,
		checklist,
	};
};
