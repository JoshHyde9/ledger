import type { Aside, Customer, Line } from "../lib/types";

import {
	boolean,
	customType,
	date,
	integer,
	jsonb,
	numeric,
	pgEnum,
	pgTable,
	serial,
	text,
	timestamp,
	unique,
} from "drizzle-orm/pg-core";

export const txType = pgEnum("tx_type", ["inv", "bill"]);
export const bankStatus = pgEnum("bank_status", ["open", "rec", "ign"]);

// Money is stored as numeric(12,2) and read back as a JS number; dates are plain YYYY-MM-DD strings
const money = (name: string) => numeric(name, { precision: 12, scale: 2, mode: "number" });
const day = (name: string) => date(name, { mode: "string" });

// Expense categories, each tied to an item on the individual tax return
export const categories = pgTable("categories", {
	id: serial("id").primaryKey(),
	name: text("name").notNull().unique(),
	ato: text("ato").notNull().default("All other expenses"),
	archived: boolean("archived").notNull().default(false),
});

export const transactions = pgTable(
	"transactions",
	{
		id: serial("id").primaryKey(),
		type: txType("type").notNull(), // inv = sale, bill = purchase
		ref: text("ref").notNull(),
		party: text("party").notNull(),
		description: text("description").notNull().default(""),
		date: day("date").notNull(),
		due: day("due"),
		amount: money("amount").notNull(), // GST-inclusive total
		gst: boolean("gst").notNull().default(true),
		paid: boolean("paid").notNull().default(false),
		paidDate: day("paid_date"),
		lines: jsonb("lines").$type<Line[]>(), // invoice line items (price ex GST)
		customer: jsonb("customer").$type<Customer>(),
		categoryId: integer("category_id").references(() => categories.id, { onDelete: "set null" }),
		createdAt: timestamp("created_at").notNull().defaultNow(),
	},
	(t) => [unique("transactions_type_ref_unique").on(t.type, t.ref)],
);

const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });

// Receipts and tax invoices, stored with the purchase they support
export const receipts = pgTable("receipts", {
	id: serial("id").primaryKey(),
	txId: integer("tx_id")
		.notNull()
		.references(() => transactions.id, { onDelete: "cascade" }),
	name: text("name").notNull(),
	mime: text("mime").notNull(),
	size: integer("size").notNull(),
	data: bytea("data").notNull(),
	createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Every attempt to email an invoice: what was sent, to whom, and whether the mail server accepted it
export const invoiceEmails = pgTable("invoice_emails", {
	id: serial("id").primaryKey(),
	txId: integer("tx_id")
		.notNull()
		.references(() => transactions.id, { onDelete: "cascade" }),
	toAddress: text("to_address").notNull(),
	subject: text("subject").notNull(),
	ok: boolean("ok").notNull(),
	error: text("error"),
	messageId: text("message_id"),
	sentAt: timestamp("sent_at").notNull().defaultNow(),
});

export const bankLines = pgTable("bank_lines", {
	id: serial("id").primaryKey(),
	date: day("date").notNull(),
	description: text("description").notNull(),
	amount: money("amount").notNull(), // positive = money in, negative = money out
	status: bankStatus("status").notNull().default("open"),
	txId: integer("tx_id").references(() => transactions.id, { onDelete: "set null" }),
	made: boolean("made").notNull().default(false), // transaction was created from this line
	aside: jsonb("aside").$type<Aside>(), // amounts to move to your tax account
	transferredOn: day("transferred_on"),
	createdAt: timestamp("created_at").notNull().defaultNow(),
});

// One row (id = 1) holding your business details
export const settings = pgTable("settings", {
	id: integer("id").primaryKey().default(1),
	name: text("name").notNull().default(""),
	abn: text("abn").notNull().default(""),
	address: text("address").notNull().default(""),
	email: text("email").notNull().default(""),
	phone: text("phone").notNull().default(""),
	bank: text("bank").notNull().default(""),
	notes: text("notes").notNull().default("Payment terms: 14 days."),
	gstRegistered: boolean("gst_registered").notNull().default(true),
	taxRate: numeric("tax_rate", { precision: 5, scale: 2, mode: "number" }).notNull().default(0),
	superRate: numeric("super_rate", { precision: 5, scale: 2, mode: "number" }).notNull().default(0),
});
