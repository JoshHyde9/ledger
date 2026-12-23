export type TxType = "inv" | "bill";

export interface Tx {
	id: number;
	type: TxType;
	ref: string;
	party: string;
	desc: string;
	date: string; // YYYY-MM-DD
	due: string;
	amt: number; // gross total
	gst: boolean; // true if amt includes 10% GST
	paid: boolean;
	paidDate?: string;
	lines?: Line[]; // invoice line items (price is ex GST); amt is the GST-inclusive total
	customer?: Customer;
	receipts?: Receipt[]; // receipts / tax invoices kept as evidence for this purchase
  emails?: InvoiceEmail[];
  categoryId?: number; // expense category (purchases)
}

export interface BankLine {
	id: number;
	date: string;
	desc: string;
	amt: number; // positive = money in, negative = money out
	st: "open" | "rec" | "ign";
	txId?: number;
	made?: boolean; // transaction was created from this line
	aside?: Aside; // amounts to move to your tax account, saved when the payment was reconciled
	transferredOn?: string; // set once you've moved them
}

export interface State {
	tx: Tx[];
  bank: BankLine[];
  categories: Category[];
}

export interface Line {
	desc: string;
	qty: number;
	price: number;
	gst: boolean;
}

export interface Customer {
	business?: string;
	abn?: string;
	address?: string;
	email?: string;
}

export interface Settings {
	name: string;
	abn: string;
	address: string;
	email: string;
	phone: string;
	bank: string;
	notes: string;
	gstRegistered: boolean;
	taxRate: number;
	superRate: number; // % of each payment (ex GST) to set aside
}

// Shape of the data the old browser-only version stored in localStorage
export interface LegacyData {
	tx: Tx[];
	bank: BankLine[];
	settings?: Settings;
}

// What to move to your tax account for one payment received (a snapshot taken at reconcile time)
export interface Aside {
	label: string;
	amount: number;
	gst: number;
	tax: number;
	super: number;
	taxRate: number;
	superRate: number;
}

// Details of a stored receipt file (the file itself is fetched from /api/receipts/<id>)
export interface Receipt {
	id: number;
	name: string;
	size: number;
}

// One emailed copy of an invoice
export interface InvoiceEmail {
	id: number;
	to: string;
	subject: string;
	ok: boolean;
	error?: string;
	sentAt: string;
}

export interface SendInput {
	to: string;
	subject: string;
	message: string;
	copyMe: boolean;
}

export interface SendResult {
	ok: boolean;
	error?: string;
}

// An expense category, and the tax return item it belongs to
export interface Category { id: number; name: string; ato: string; archived: boolean; }
