"use client";
import { createContext, type ReactNode, useContext, useEffect, useRef, useState } from "react";
import * as actions from "@/app/actions";
import { defaultSettings } from "./defaults";

export {
	fmt,
	gst,
	lineGst,
	lineNet,
	net,
	sum,
} from "./money";

import type { Aside, LegacyData, SendInput, SendResult, Settings, State, Tx } from "./types";

export const pad = (n: number) => String(n).padStart(2, "0");
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; // local date, not UTC
export const today = () => ymd(new Date());
export const addDays = (n: number) => {
	const d = new Date();
	d.setDate(d.getDate() + n);
	return ymd(d);
};

export const status = (t: Tx) => (t.paid ? "Paid" : t.due && t.due < today() ? "Overdue" : "Awaiting payment");

// ABN check: subtract 1 from the first digit, weight the 11 digits, sum must divide by 89
export const validAbn = (s: string) => {
	const d = s.replace(/\s/g, "");
	if (!/^\d{11}$/.test(d)) return false;
	const w = [10, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19],
		n = d.split("").map(Number);
	n[0] -= 1;
	return n.reduce((a, x, i) => a + x * w[i], 0) % 89 === 0;
};

// Australian financial year runs July–June
export type PeriodKey = "month" | "quarter" | "fy" | "all";
export function periods(): Record<PeriodKey, [string, string]> {
	const D = new Date(),
		Y = D.getFullYear(),
		M = D.getMonth(),
		off = (M + 6) % 12;
	const start = (mi: number) => (mi > M ? Y - 1 : Y) + "-" + pad(mi + 1) + "-01";
	return {
		month: ["This month", start(M)],
		quarter: ["This quarter", start((6 + off - (off % 3)) % 12)],
		fy: ["This financial year (Jul–Jun)", start(6)],
		all: ["All time", "0000-01-01"],
	};
}

const fileData = (file: File) => {
	const f = new FormData();
	f.append("file", file);
	return f;
};

export interface Actions {
	addTx: (f: Omit<Tx, "id" | "ref" | "paid" | "paidDate">) => void;
	addPurchase: (f: Omit<Tx, "id" | "ref" | "paid" | "paidDate">, receipt?: File) => void;
	uploadReceipt: (txId: number, file: File) => Promise<boolean>;
	deleteReceipt: (id: number) => void;
	updateTx: (id: number, f: Omit<Tx, "id" | "ref" | "paid" | "paidDate">) => void;
	pay: (id: number) => void;
	del: (id: number) => void;
	setCategory: (txId: number, categoryId: number | null) => void;
	addCategory: (name: string, ato: string) => void;
	updateCategory: (id: number, p: { name?: string; ato?: string; archived?: boolean }) => void;
	addBank: (lines: Parameters<typeof actions.addBank>[0]) => void;
	reconcile: (bankId: number, txId: number, aside?: Aside) => void;
	create: (bankId: number, party: string, gst: boolean, aside?: Aside) => void;
	ignore: (bankId: number) => void;
	deleteBankLine: (bankId: number) => void;
	clearBankLines: (status: "open" | "ign") => void;
	undo: (bankId: number) => void;
	transfer: (bankId: number, done: boolean) => void;
	transferAll: () => void;
	sample: () => void;
	sampleBank: () => void;
	importLegacy: (d: LegacyData) => Promise<boolean>;
	sendInvoice: (txId: number, input: SendInput) => Promise<SendResult>;
}
interface LedgerCtx {
	S: State;
	A: Actions;
	ready: boolean;
	error: string;
	settings: Settings;
	setSettings: (s: Settings) => void;
}
const Ctx = createContext<LedgerCtx | null>(null);
export const useLedger = (): LedgerCtx => {
	const c = useContext(Ctx);
	if (!c) throw new Error("useLedger must be used inside LedgerProvider");
	return c;
};

// State lives in Postgres. Each action calls a server action (app/actions.ts) and swaps in the fresh result.
export function LedgerProvider({ children }: { children: ReactNode }) {
	const [S, setS] = useState<State>({ tx: [], bank: [], categories: [] });
	const [settings, setSettingsState] = useState<Settings>(defaultSettings);
	const [ready, setReady] = useState(false);
	const [error, setError] = useState("");
	const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

	const fail = (e: unknown) => {
		console.error(e);
		setError("Something went wrong saving that. If it keeps happening, check the database is running: bun run db:up");
	};
	const run = async (p: Promise<State | { S: State; settings: Settings }>) => {
		try {
			const r = await p;
			if ("S" in r) {
				setS(r.S);
				setSettingsState(r.settings);
			} else setS(r);
			setError("");
			return true;
		} catch (e) {
			fail(e);
			return false;
		}
	};
	useEffect(() => {
		run(actions.loadAll()).finally(() => setReady(true));
	}, []);

	// Settings update instantly on screen and save to the database shortly after you stop typing
	const setSettings = (s: Settings) => {
		setSettingsState(s);
		clearTimeout(timer.current);
		timer.current = setTimeout(() => actions.saveSettings(s).catch(fail), 600);
	};

	const A: Actions = {
		addTx: (f) => {
			run(actions.addTx(f));
		},
		addPurchase: (f, file) => {
			run(actions.addPurchase(f, file ? fileData(file) : undefined));
		},
		uploadReceipt: (txId, file) => run(actions.uploadReceipt(txId, fileData(file))),
		deleteReceipt: (id) => {
			run(actions.deleteReceipt(id));
		},
		updateTx: (id, f) => {
			run(actions.updateTx(id, f));
		},
		pay: (id) => {
			run(actions.pay(id, today()));
		},
		del: (id) => {
			run(actions.del(id));
		},
		setCategory: (id, c) => {
			run(actions.setCategory(id, c));
		},
		addCategory: (n, a) => {
			run(actions.addCategory(n, a));
		},
		updateCategory: (id, p) => {
			run(actions.updateCategory(id, p));
		},
		addBank: (l) => {
			run(actions.addBank(l));
		},
		reconcile: (b, t, a) => {
			run(actions.reconcile(b, t, a));
		},
		create: (b, p, g, a) => {
			run(actions.create(b, p, g, a));
		},
		ignore: (b) => {
			run(actions.ignore(b));
		},
		deleteBankLine: (b) => {
			run(actions.deleteBankLine(b));
		},
		clearBankLines: (st) => {
			run(actions.clearBankLines(st));
		},
		undo: (b) => {
			run(actions.undo(b));
		},
		transfer: (b, done) => {
			run(actions.transfer(b, done ? today() : null));
		},
		transferAll: () => {
			run(actions.transferAll(today()));
		},
		sample: () => {
			run(actions.sample(today()));
		},
		sampleBank: () => {
			run(actions.sampleBank(today()));
		},
		importLegacy: (d) => run(actions.importLegacy(d)),
		sendInvoice: async (id, input) => {
			try {
				const r = await actions.sendInvoice(id, input);

				setS(r.S);
				setError("");
				return r.result;
			} catch (e) {
				fail(e);

				return {
					ok: false,
					error: "Something went wrong sending that. Check the server log.",
				};
			}
		},
	};
	return <Ctx.Provider value={{ S, A, ready, error, settings, setSettings }}>{children}</Ctx.Provider>;
}
