import type { Line, Settings, Tx } from "./types";

import { Document, Page, renderToBuffer, StyleSheet, Text, View } from "@react-pdf/renderer";

import { fmt, lineGst, lineNet, net, sum } from "./money";

const dmy = (s?: string | null) => (s ? s.split("-").reverse().join("/") : "");

const c = StyleSheet.create({
	page: { padding: 42, fontSize: 10, fontFamily: "Helvetica", color: "#0f172a", lineHeight: 1.35 },
	split: { flexDirection: "row", justifyContent: "space-between" },
	title: { fontSize: 24, fontFamily: "Helvetica-Bold" },
	bold: { fontFamily: "Helvetica-Bold" },
	right: { textAlign: "right" },
	muted: { color: "#64748b" },
	label: { fontSize: 8, color: "#64748b", textTransform: "uppercase", marginBottom: 2 },
	paid: {
		marginTop: 8,
		alignSelf: "flex-start",
		borderWidth: 1.5,
		borderColor: "#059669",
		color: "#047857",
		paddingVertical: 2,
		paddingHorizontal: 6,
		fontFamily: "Helvetica-Bold",
	},
	head: {
		flexDirection: "row",
		borderBottomWidth: 1.5,
		borderBottomColor: "#cbd5e1",
		paddingBottom: 4,
		marginTop: 26,
		color: "#64748b",
	},
	row: { flexDirection: "row", borderBottomWidth: 0.5, borderBottomColor: "#e2e8f0", paddingVertical: 5 },
	totals: { marginTop: 12, width: 210, alignSelf: "flex-end" },
	tline: { flexDirection: "row", justifyContent: "space-between", marginTop: 2 },
	grand: {
		flexDirection: "row",
		justifyContent: "space-between",
		marginTop: 5,
		paddingTop: 5,
		borderTopWidth: 1.5,
		borderTopColor: "#cbd5e1",
		fontFamily: "Helvetica-Bold",
		fontSize: 12,
	},
});

const W = { desc: 4, qty: 0.8, price: 1.7, gst: 1.4, amt: 1.7 };

const Cell = ({ w, children, right, bold }: { w: number; children: string; right?: boolean; bold?: boolean }) => (
	<Text style={[{ flex: w }, right ? c.right : {}, bold ? c.bold : {}]}>{children}</Text>
);

function InvoiceDoc({ t, s }: { t: Tx; s: Settings }) {
	// Older invoices have no line items, so show their total as one line
	const lines: Line[] = t.lines ?? [{ desc: t.desc || "Services", qty: 1, price: net(t), gst: t.gst }];
	const sub = sum(lines, lineNet),
		g = sum(lines, lineGst),
		isTax = g > 0,
		cust = t.customer ?? {};
	const heading = isTax ? "Tax invoice" : "Invoice";

	return (
		<Document title={`${heading} ${t.ref}`} author={s.name || undefined}>
			<Page size="A4" style={c.page}>
				<View style={c.split}>
					<View>
						<Text style={c.title}>{heading}</Text>
						{t.paid ? <Text style={c.paid}>PAID {dmy(t.paidDate)}</Text> : null}
					</View>
					<View style={c.right}>
						<Text style={[c.bold, { fontSize: 12 }]}>{s.name || "Your business name"}</Text>
						{s.abn ? <Text>ABN {s.abn}</Text> : null}
						{s.address ? <Text>{s.address}</Text> : null}
						{s.email ? <Text>{s.email}</Text> : null}
						{s.phone ? <Text>{s.phone}</Text> : null}
					</View>
				</View>

				<View style={[c.split, { marginTop: 26 }]}>
					<View style={{ maxWidth: 260 }}>
						<Text style={c.label}>Bill to</Text>
						{cust.business ? <Text style={c.bold}>{cust.business}</Text> : null}
						{cust.business ? (
							t.party !== cust.business ? (
								<Text>{t.party}</Text>
							) : null
						) : (
							<Text style={c.bold}>{t.party}</Text>
						)}
						{cust.abn ? <Text>ABN {cust.abn}</Text> : null}
						{cust.address ? <Text>{cust.address}</Text> : null}
						{cust.email ? <Text>{cust.email}</Text> : null}
					</View>
					<View style={c.right}>
						<Text>
							<Text style={c.muted}>Invoice no. </Text>
							{t.ref}
						</Text>
						<Text>
							<Text style={c.muted}>Issue date </Text>
							{dmy(t.date)}
						</Text>
						<Text>
							<Text style={c.muted}>Due date </Text>
							{dmy(t.due)}
						</Text>
					</View>
				</View>

				<View style={c.head}>
					<Cell w={W.desc}>Description</Cell>
					<Cell w={W.qty} right>
						Qty
					</Cell>
					<Cell w={W.price} right>
						{isTax ? "Unit price (ex GST)" : "Unit price"}
					</Cell>
					{isTax ? (
						<Cell w={W.gst} right>
							GST
						</Cell>
					) : null}
					<Cell w={W.amt} right>
						{isTax ? "Amount (ex GST)" : "Amount"}
					</Cell>
				</View>
				{lines.map((l, i) => (
					<View key={i} style={c.row} wrap={false}>
						<Cell w={W.desc}>{l.desc}</Cell>
						<Cell w={W.qty} right>
							{String(l.qty)}
						</Cell>
						<Cell w={W.price} right>
							{fmt(l.price)}
						</Cell>
						{isTax ? (
							<Cell w={W.gst} right>
								{l.gst ? fmt(lineGst(l)) : "GST-free"}
							</Cell>
						) : null}
						<Cell w={W.amt} right>
							{fmt(lineNet(l))}
						</Cell>
					</View>
				))}

				<View style={c.totals} wrap={false}>
					{isTax ? (
						<View style={c.tline}>
							<Text>Subtotal</Text>
							<Text>{fmt(sub)}</Text>
						</View>
					) : null}
					{isTax ? (
						<View style={c.tline}>
							<Text>GST</Text>
							<Text>{fmt(g)}</Text>
						</View>
					) : null}
					<View style={c.grand}>
						<Text>Total AUD</Text>
						<Text>{fmt(t.amt)}</Text>
					</View>
					{g > 0 ? (
						<Text style={[c.right, c.muted, { fontSize: 8, marginTop: 2 }]}>Total includes GST of {fmt(g)}</Text>
					) : null}
				</View>

				{s.bank ? (
					<View style={{ marginTop: 28 }} wrap={false}>
						<Text style={c.bold}>Payment details</Text>
						<Text>{s.bank}</Text>
					</View>
				) : null}
				{s.notes ? <Text style={[c.muted, { marginTop: 14 }]}>{s.notes}</Text> : null}
			</Page>
		</Document>
	);
}

export const renderInvoicePdf = (t: Tx, s: Settings) => renderToBuffer(<InvoiceDoc t={t} s={s} />);
