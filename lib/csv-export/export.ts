import type { BankLine, Tx } from "../types";
import type { EvidenceReceipt, } from "./evidence-pdf";

import { createHash } from "node:crypto";
import { strToU8, Zip, ZipDeflate, ZipPassThrough } from "fflate";

import { getLedger, getReceipt, getSettings } from "../../db/queries";
import { categorySummary } from "../categories";
import { renderInvoicePdf } from "../invoice-pdf";
import { gst, lineGst, lineNet, net } from "../money";
import { sniffMime } from "../receipts";
import { csv } from "./csv";
import { renderEvidencePdf } from "./evidence-pdf";

const dmy = (s?: string) => (s ? s.split("-").reverse().join("/") : "");
// Names inside the ZIP come from people (suppliers, file names), so they are cleaned: no folders, no "..", no odd characters
const safe = (s: string) =>
	s
		.replace(/[^\w .-]+/g, "_")
		.replace(/^[. ]+/, "_")
		.trim()
		.slice(0, 60) || "file";
const byDate = (a: { date: string; id: number }, b: { date: string; id: number }) =>
	a.date.localeCompare(b.date) || a.id - b.id;
const stamp = () =>
	new Date().toLocaleString("en-AU", { timeZone: "Australia/Melbourne", dateStyle: "medium", timeStyle: "short" });

// Builds a ZIP of your records for a period and streams it, loading one receipt at a time so memory stays small
export async function exportZip(range: { from?: string; to?: string }) {
	const { from, to } = range;
	const [S, settings] = await Promise.all([getLedger(), getSettings()]);
	const inRange = (d: string) => (!from || d >= from) && (!to || d <= to);
	const sales = S.tx.filter((t) => t.type === "inv" && inRange(t.date)).sort(byDate);
	const buys = S.tx.filter((t) => t.type === "bill" && inRange(t.date)).sort(byDate);
	const lineOf = (t: Tx) => S.bank.find((b) => b.txId === t.id && b.st === "rec");
	const catOf = (t: Tx) => S.categories.find((c) => c.id === t.categoryId);

	// bank lines in the period, plus any line matched to an included item (a payment can land just after the period ends)
	const wanted = new Set([
		...S.bank.filter((b) => inRange(b.date)).map((b) => b.id),
		...[...sales, ...buys]
			.map(lineOf)
			.filter((b): b is BankLine => !!b)
			.map((b) => b.id),
	]);
	const bank = S.bank.filter((b) => wanted.has(b.id)).sort(byDate);
	const label = new Map(S.tx.map((t) => [t.id, `${t.ref} ${t.party}`]));
	const folder = (t: Tx) => `${t.ref} - ${safe(t.party)}`;
	const rpath = (t: Tx, r: { id: number; name: string }) => `receipts/${folder(t)}/${r.id}-${safe(r.name)}`;
	const period = from || to ? `${from ? dmy(from) : "the beginning"} to ${to ? dmy(to) : "today"}` : "All records";
	const filename = `ledger-export-${from || to ? `${from ?? "start"}-to-${to ?? "today"}` : "all"}-${new Date().toISOString().slice(0, 10)}.zip`;
	const made = stamp();
	const business = { name: settings.name, abn: settings.abn };

	const stream = new ReadableStream<Uint8Array>({
		async start(controller) {
			const zip = new Zip((err, chunk, final) => {
				if (err) controller.error(err);
				else {
					controller.enqueue(chunk);
					if (final) controller.close();
				}
			});
			const manifest: string[][] = [["File", "Bytes", "SHA-256"]],
				problems: string[] = [];
			const add = (path: string, data: Uint8Array, compress = true) => {
				const f = compress ? new ZipDeflate(path, { level: 6 }) : new ZipPassThrough(path); // photos and PDFs are already compressed
				zip.add(f);
				f.push(data, true);
				manifest.push([path, String(data.length), createHash("sha256").update(data).digest("hex")]);
			};
			const addText = (path: string, s: string) => add(path, strToU8(s));
			try {
				const lastSent = (t: Tx) =>
					dmy(
						t.emails
							?.filter((e) => e.ok)
							.at(-1)
							?.sentAt.slice(0, 10),
					);
				addText(
					"sales.csv",
					csv([
						[
							"Reference",
							"Type",
							"Customer",
							"Business",
							"Customer ABN",
							"Customer email",
							"Issue date",
							"Due date",
							"Status",
							"Paid date",
							"Net (ex GST)",
							"GST",
							"Total",
							"Last emailed",
							"Bank statement date",
							"Bank statement description",
						],
						...sales.map((t) => {
							const b = lineOf(t);
							return [
								t.ref,
								t.gst ? "Tax invoice" : "Invoice",
								t.party,
								t.customer?.business,
								t.customer?.abn,
								t.customer?.email,
								dmy(t.date),
								dmy(t.due),
								t.paid ? "Paid" : "Unpaid",
								dmy(t.paidDate),
								net(t),
								gst(t),
								t.amt,
								lastSent(t),
								dmy(b?.date),
								b?.desc,
							];
						}),
					]),
				);
				addText(
					"invoice-lines.csv",
					csv([
						["Invoice", "Line", "Description", "Qty", "Unit price (ex GST)", "GST", "Line total (ex GST)"],
						...sales.flatMap((t) =>
							(t.lines ?? [{ desc: t.desc, qty: 1, price: net(t), gst: t.gst }]).map((l, i) => [
								t.ref,
								i + 1,
								l.desc,
								l.qty,
								l.price,
								lineGst(l),
								lineNet(l),
							]),
						),
					]),
				);
				addText(
					"purchases.csv",
					csv([
						[
							"Reference",
							"Supplier",
							"Description",
							"Date",
							"Status",
							"Paid date",
							"Net (ex GST)",
							"GST",
							"Total",
							"Receipts attached",
							"Receipt files",
							"Bank statement date",
							"Bank statement description",
							"Bank statement amount",
							"Claim-ready",
						],
						...buys.map((t) => {
							const b = lineOf(t),
								rs = t.receipts ?? [];
							return [
								t.ref,
								t.party,
								t.desc,
								catOf(t)?.name,
								catOf(t)?.ato,
								dmy(t.date),
								t.paid ? "Paid" : "Unpaid",
								dmy(t.paidDate),
								net(t),
								gst(t),
								t.amt,
								rs.length,
								rs.map((r) => rpath(t, r)).join("; "),
								dmy(b?.date),
								b?.desc,
								b ? Math.abs(b.amt) : undefined,
								rs.length > 0 && !!b,
							];
						}),
					]),
				);
				addText(
					"bank-lines.csv",
					csv([
						[
							"Date",
							"Description",
							"Amount",
							"Status",
							"Matched to",
							"Set aside: GST",
							"Set aside: tax",
							"Set aside: super",
							"Transferred on",
						],
						...bank.map((b) => [
							dmy(b.date),
							b.desc,
							b.amt,
							b.st === "rec"
								? b.made
									? "Reconciled (created from line)"
									: "Reconciled"
								: b.st === "ign"
									? "Ignored"
									: "To reconcile",
							b.txId ? label.get(b.txId) : "",
							b.aside?.gst,
							b.aside?.tax,
							b.aside?.super,
							dmy(b.transferredOn),
						]),
					]),
				);

				const cs = categorySummary(buys, S.categories, settings.gstRegistered);
				const claimHead = settings.gstRegistered ? "Amount to claim (ex GST)" : "Amount to claim (incl GST)";

				addText(
					"expenses-by-category.csv",
					csv([
						["Category", "Tax return item", "Purchases", "GST", claimHead],
						...cs.byCategory.map((r) => [r.name, r.ato, r.count, r.gst, r.amount]),
						["Total", "", cs.byCategory.reduce((n, r) => n + r.count, 0), cs.gst, cs.total],
					]),
				);
				addText(
					"expenses-by-tax-item.csv",
					csv([
						["Tax return item", "Purchases", claimHead],
						...cs.byAto.map((r) => [r.ato, r.count, r.amount]),
						...(cs.uncategorised
							? [["Uncategorised (not in any item yet)", cs.uncategorised.count, cs.uncategorised.amount]]
							: []),
					]),
				);

				const sent = [...sales].flatMap((t) =>
					(t.emails ?? []).map((e) => [
						t.ref,
						e.to,
						e.subject,
						e.sentAt.replace("T", " ").slice(0, 19) + " UTC",
						e.ok ? "Sent" : "Failed",
						e.error,
					]),
				);
				if (sent.length)
					addText("invoice-emails.csv", csv([["Invoice", "To", "Subject", "When", "Result", "Error"], ...sent]));
				addText(
					"ledger-data.json",
					JSON.stringify(
						{
							exportedAt: new Date().toISOString(),
							period: { from: from ?? null, to: to ?? null },
							settings,
							transactions: [...sales, ...buys],
							bankLines: bank,
						},
						null,
						2,
					),
				);

				for (const t of sales) {
					// the invoice exactly as it would be emailed
					try {
						add(`invoices/${safe(t.ref)}.pdf`, new Uint8Array(await renderInvoicePdf(t, settings)), false);
					} catch (e) {
						console.error(e);
						problems.push(`Could not create the PDF for ${t.ref}.`);
					}
				}
				for (const t of buys) {
					const evidence: EvidenceReceipt[] = [];
					for (const r of t.receipts ?? []) {
						const rec = await getReceipt(r.id);
						if (!rec) {
							problems.push(`A receipt for ${t.ref} could not be read (${r.name}).`);
							continue;
						}
						const bytes = new Uint8Array(rec.data),
							path = rpath(t, r),
							mime = sniffMime(bytes);
						add(path, bytes, false);
						evidence.push({
							name: r.name,
							path,
							embed:
								mime === "image/png"
									? { data: rec.data, format: "png" }
									: mime === "image/jpeg"
										? { data: rec.data, format: "jpg" }
										: undefined,
						});
					}
					try {
						add(
							`evidence/${folder(t)}.pdf`,
							new Uint8Array(await renderEvidencePdf({ tx: t, line: lineOf(t), receipts: evidence, business, made })),
							false,
						);
					} catch (e) {
						console.error(e);
						problems.push(`Could not create the evidence PDF for ${t.ref}.`);
					}
				}

				const missing = buys.filter((t) => !(t.receipts?.length && lineOf(t)));
				addText(
					"README.txt",
					[
						"LEDGER EXPORT",
						"=============",
						`Business: ${settings.name || "(not set)"}${settings.abn ? "  ABN " + settings.abn : ""}`,
						`Period:   ${period} (by invoice or purchase date)`,
						`Created:  ${made}`,
						`Contents: ${sales.length} sales, ${buys.length} purchases, ${bank.length} bank statement lines`,
						"",
						"FILES",
						"sales.csv, invoice-lines.csv   Your invoices and their line items.",
						"purchases.csv                Your purchases, with their receipt and bank statement details and a Claim-ready column.",
						"expenses-by-category.csv, expenses-by-tax-item.csv   Your purchases totalled by category and by tax return item.",
						"bank-lines.csv               The bank statement lines you imported and how each was reconciled.",
						"invoices/                    A PDF of each sale, the same one that is emailed to customers.",
						"receipts/                    The original receipt and tax invoice files, in a folder per purchase.",
						"evidence/                    One PDF per purchase: the purchase, its bank statement line and its receipt on one page.",
						"ledger-data.json             All of the above as raw data, for restoring or moving to other software.",
						"manifest.csv                 The size and SHA-256 fingerprint of every file here, to show nothing has changed since this export.",
						"",
						`NEEDS ATTENTION: ${missing.length ? missing.length + " purchase(s) are missing a receipt or a bank match: " + missing.map((t) => t.ref).join(", ") : "none, every purchase in this period has a receipt and a matched bank line."}`,
						...(problems.length ? ["", "PROBLEMS DURING THIS EXPORT", ...problems.map((p) => "- " + p)] : []),
						"",
						"KEEPING RECORDS",
						"Business records need to be kept for at least 5 years (ATO). This export is a copy of what is in Ledger.",
						"Keep your bank's own statements as well, and store this ZIP somewhere safe that is separate from this computer.",
					].join("\r\n") + "\r\n",
				);
				addText("manifest.csv", csv(manifest));
			} catch (e) {
				controller.error(e);
				return;
			}
			zip.end();
		},
	});
	return { stream, filename };
}
