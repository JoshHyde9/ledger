import { getSettings, getTx } from "@/db/queries";
import { renderInvoicePdf } from "@/lib/invoice-pdf";

// The invoice as a real PDF file (also what gets attached to emails)
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
	const { id } = await params;
	const n = Number(id);
  const t = Number.isInteger(n) ? await getTx(n) : undefined;

	if (t?.type !== "inv") return new Response("Not found", { status: 404 });

  const pdf = await renderInvoicePdf(t, await getSettings());

  return new Response(new Uint8Array(pdf), {
		headers: {
			"Content-Type": "application/pdf",
			"Content-Disposition": `inline; filename="${t.ref}.pdf"`,
			"Cache-Control": "no-store",
			"X-Content-Type-Options": "nosniff",
		},
	});
}
