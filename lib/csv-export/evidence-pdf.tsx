import type { BankLine, Tx } from "../types";

import { Document, Image, Page, renderToBuffer, StyleSheet, Text, View } from "@react-pdf/renderer";

import { gst } from "../money";

export interface EvidenceReceipt {
	name: string;
	path: string;
	embed?: { data: Buffer; format: "png" | "jpg" };
}

const aud = (n: number) => n.toLocaleString("en-AU", { style: "currency", currency: "AUD" });
const dmy = (s?: string) => (s ? s.split("-").reverse().join("/") : "");
const st = StyleSheet.create({
	page: { padding: 40, fontSize: 10, color: "#0f172a", fontFamily: "Helvetica" },
	between: { flexDirection: "row", justifyContent: "space-between" },
	title: { fontSize: 20, fontFamily: "Helvetica-Bold" },
	muted: { color: "#64748b" },
	h: { fontSize: 8, color: "#64748b", marginTop: 16, marginBottom: 3, fontFamily: "Helvetica-Bold" },
	row: {
		flexDirection: "row",
		justifyContent: "space-between",
		borderBottomWidth: 0.5,
		borderBottomColor: "#e2e8f0",
		paddingVertical: 3,
	},
	warn: { borderWidth: 1, borderColor: "#d97706", backgroundColor: "#fffbeb", color: "#78350f", padding: 6 },
});
const Row = ({ k, v }: { k: string; v: string }) => (
	<View style={st.row}>
		<Text style={st.muted}>{k}</Text>
		<Text style={{ maxWidth: 360, textAlign: "right" }}>{v}</Text>
	</View>
);

// One page (more if the receipt photos need it) that puts a purchase, its bank statement line and its receipt side by side
function Evidence({
	tx,
	line,
	receipts,
	business,
	made,
}: {
	tx: Tx;
	line?: BankLine;
	receipts: EvidenceReceipt[];
	business: { name: string; abn: string };
	made: string;
}) {
	return (
		<Document title={`${tx.ref} evidence - ${tx.party}`} author={business.name}>
			<Page size="A4" style={st.page}>
				<View style={st.between}>
					<View>
						<Text style={st.title}>Purchase evidence</Text>
						<Text style={st.muted}>
							{tx.ref} · {tx.party}
						</Text>
					</View>
					<View style={{ textAlign: "right" }}>
						{!!business.name && <Text style={{ fontFamily: "Helvetica-Bold" }}>{business.name}</Text>}
						{!!business.abn && <Text>ABN {business.abn}</Text>}
					</View>
				</View>
				<Text style={st.h}>THE PURCHASE</Text>
				<Row k="Supplier" v={tx.party} />
				{!!tx.desc && <Row k="Description" v={tx.desc} />}
				<Row k="Date" v={dmy(tx.date)} />
				<Row k="Total" v={aud(tx.amt)} />
				<Row k="GST included" v={tx.gst ? aud(gst(tx)) : "None"} />
				<Text style={st.h}>BANK STATEMENT</Text>
				{line ? (
					<>
						<Row k="Date on statement" v={dmy(line.date)} />
						<Row k="Description on statement" v={line.desc} />
						<Row k="Amount" v={aud(Math.abs(line.amt)) + (line.amt < 0 ? " out" : " in")} />
						<Row
							k="Reconciled"
							v={line.made ? "Created from this statement line" : "Statement line matched to this purchase"}
						/>
					</>
				) : (
					<Text style={st.warn}>No bank statement line is matched to this purchase yet.</Text>
				)}
				<Text style={st.h}>RECEIPT OR TAX INVOICE</Text>
				{receipts.length === 0 && <Text style={st.warn}>No receipt or tax invoice has been attached yet.</Text>}
				{receipts.map((r, i) => (
					<View key={i} style={{ marginBottom: 10 }} wrap={false}>
						<Text style={{ fontFamily: "Helvetica-Bold" }}>{r.name}</Text>
						<Text style={[st.muted, { fontSize: 8 }]}>Original file in this export: {r.path}</Text>
						{r.embed ? (
							<Image
								src={r.embed}
								style={{ marginTop: 4, maxWidth: 480, maxHeight: 380, objectFit: "contain", objectPositionX: 0 }}
							/>
						) : (
							<Text style={[st.muted, { marginTop: 4 }]}>
								This file type is not shown here. Open the original file above.
							</Text>
						)}
					</View>
				))}
				<Text style={[st.muted, { fontSize: 8, marginTop: 14 }]}>
					Prepared from your Ledger records on {made}. Keep business records for at least 5 years.
				</Text>
			</Page>
		</Document>
	);
}

export const renderEvidencePdf = (p: {
	tx: Tx;
	line?: BankLine;
	receipts: EvidenceReceipt[];
	business: { name: string; abn: string };
	made: string;
}) => renderToBuffer(<Evidence {...p} />);
