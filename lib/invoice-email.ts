import type { Settings, Tx } from "./types";

import { fmt } from "./money";

const dmy = (s?: string) => (s ? s.split("-").reverse().join("/") : "");

export const defaultEmail = (t: Tx, s: Settings) => {
	const kind = t.gst ? "Tax invoice" : "Invoice";

	const contact = t.party && t.party !== t.customer?.business ? t.party : "";

	const body = [
		contact ? `Hi ${contact},` : "Hello,",
		"",
		`Please find attached ${kind.toLowerCase()} ${t.ref} for ${fmt(t.amt)}${t.due ? `, due ${dmy(t.due)}` : ""}.`,
		...(s.bank ? ["", "You can pay by bank transfer to:", s.bank] : []),
		"",
		"Thank you,",
		s.name,
	]
		.join("\n")
		.trimEnd();
	return { subject: `${kind} ${t.ref} from ${s.name || "us"}`, body };
};
