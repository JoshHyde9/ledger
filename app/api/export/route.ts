import { exportZip } from "@/lib/csv-export/export";

export const dynamic = "force-dynamic";

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const valid = (s: string) => DAY.test(s) && !Number.isNaN(Date.parse(s));

// GET /api/export?from=YYYY-MM-DD&to=YYYY-MM-DD   (both optional; no dates = everything)
export async function GET(req: Request) {
	const q = new URL(req.url).searchParams,
		from = q.get("from") || undefined,
		to = q.get("to") || undefined;
	if ((from && !valid(from)) || (to && !valid(to)))
		return new Response("Dates must look like 2026-07-01.", { status: 400 });
	if (from && to && from > to) return new Response("The start date is after the end date.", { status: 400 });
	const { stream, filename } = await exportZip({ from, to });
	return new Response(stream, {
		headers: {
			"Content-Type": "application/zip",
			"Content-Disposition": `attachment; filename="${filename}"`,
			"X-Content-Type-Options": "nosniff",
			"Cache-Control": "private, no-store",
		},
	});
}
