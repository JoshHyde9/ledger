export const TAX_CHECKLIST_ITEMS = [
	{
		key: "review-income",
		title: "Review business income",
		description: "Check that all income and sales have been recorded for the financial year.",
		sortOrder: 1,
	},
	{
		key: "review-expenses",
		title: "Review business expenses",
		description: "Check expenses are recorded, correctly categorised and business-related.",
		sortOrder: 2,
	},
	{
		key: "categorise-transactions",
		title: "Complete transaction categorisation",
		description: "Make sure all purchases have an appropriate expense category.",
		sortOrder: 3,
	},
	{
		key: "collect-receipts",
		title: "Check receipts and supporting documents",
		description: "Ensure receipts and other supporting documents are attached and accessible.",
		sortOrder: 4,
	},
	{
		key: "review-assets",
		title: "Review business assets",
		description: "Check asset purchases, depreciation details and any asset disposals.",
		sortOrder: 5,
	},
	{
		key: "review-business-use",
		title: "Review business-use percentages",
		description: "Check that private and business-use proportions are correctly recorded.",
		sortOrder: 6,
	},
	{
		key: "review-bank",
		title: "Reconcile bank transactions",
		description: "Review outstanding bank transactions and resolve any unmatched entries.",
		sortOrder: 7,
	},
	{
		key: "final-review",
		title: "Complete final tax review",
		description: "Review the tax summary and supporting records before lodging.",
		sortOrder: 8,
	},
] as const;
