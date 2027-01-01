import type { Tx } from "@/lib/types";
import type { CustomerLookupField, } from "./customers";
import type {
	InvoiceDraft,
	InvoiceKind,
	LineItemDraft,
} from "./invoice-form";

import { useState } from "react";

import { lineGst, lineNet, sum, useLedger } from "@/lib/ledger";

import { autofillCustomer, businessNames, customerNames } from "./customers";
import {
	buildInvoice,
	completeLines,
	draftFromCopy,
	draftFromInvoice,
	emptyDraft,
	emptyLineItem,
	toLine,
	validateInvoice,
} from "./invoice-form";

export const useInvoiceForm = (editing?: Tx, onDone?: () => void, copyOf?: Tx) => {
	const { S: ledger, A: actions, settings } = useLedger();
	const canChargeGst = settings.gstRegistered;

	const defaultKind: InvoiceKind = canChargeGst ? "tax" : "std";
	const [kind, setKind] = useState<InvoiceKind>(() => {
		const source = editing ?? copyOf;
    if (editing) return source?.gst ? "tax" : "std";

		return defaultKind;
  });

	const [draft, setDraft] = useState<InvoiceDraft>(() => {
		if (editing) return draftFromInvoice(editing);

		return copyOf ? draftFromCopy(copyOf) : emptyDraft();
	});

	const [error, setError] = useState("");

	const isTaxInvoice = kind === "tax" && canChargeGst;
	const lines = draft.lineItems.map((item) => toLine(item, isTaxInvoice));

	const selectKind = (nextKind: InvoiceKind) => {
		setKind(nextKind);
		setError("");
	};

	const updateDraft = (changes: Partial<InvoiceDraft>) => setDraft((current) => ({ ...current, ...changes }));

	const selectCustomer = (field: CustomerLookupField, value: string) =>
		setDraft((current) => autofillCustomer(current, field, value, ledger.tx));

	const updateLineItem = (index: number, changes: Partial<LineItemDraft>) =>
		setDraft((current) => ({
			...current,
			lineItems: current.lineItems.map((item, i) => (i === index ? { ...item, ...changes } : item)),
		}));

	const addLineItem = () => setDraft((current) => ({ ...current, lineItems: [...current.lineItems, emptyLineItem()] }));

	const removeLineItem = (index: number) =>
		setDraft((current) => ({ ...current, lineItems: current.lineItems.filter((_, i) => i !== index) }));

	const reset = () => {
		setDraft(emptyDraft());
		setError("");
	};

	// Editing: leave edit mode. New invoice: clear the form
	const cancel = () => {
		if (editing || copyOf) {
			onDone?.();
			return;
		}

		setKind(defaultKind);
		reset();
	};

	const save = () => {
		const linesToSave = completeLines(draft.lineItems, isTaxInvoice);
		const problem = validateInvoice(draft, linesToSave, isTaxInvoice);
		if (problem) {
			setError(problem);
			return;
		}
		const invoice = buildInvoice(draft, linesToSave);
		if (editing) {
			actions.updateTx(editing.id, invoice);
			onDone?.();
			return;
		}
		actions.addTx(invoice);
    reset();
    if (copyOf) onDone?.();
	};

	return {
		settings,
		canChargeGst,
		kind,
		isTaxInvoice,
		selectKind,
		draft,
		updateDraft,
		selectCustomer,
		customerNames: customerNames(ledger.tx),
		businessNames: businessNames(ledger.tx),
		addLineItem,
		updateLineItem,
		removeLineItem,
		subtotal: sum(lines, lineNet),
		gstTotal: sum(lines, lineGst),
		error,
		save,
		cancel,
	};
};
