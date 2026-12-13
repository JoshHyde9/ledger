import { getReceipt } from '@/db/queries';

// Serves a stored receipt. Only the file types accepted at upload are ever stored, and they are sent with
// headers that stop the browser running anything inside them.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const r = Number.isInteger(Number(id)) ? await getReceipt(Number(id)) : undefined;
  if (!r) return new Response('Not found', { status: 404 });
  return new Response(new Uint8Array(r.data), {
    headers: {
      'Content-Type': r.mime,
      'Content-Disposition': `inline; filename*=UTF-8''${encodeURIComponent(r.name)}`,
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; img-src data:; style-src 'unsafe-inline'; sandbox",
      'Cache-Control': 'private, max-age=3600',
    },
  });
}
