export const MAX_BYTES = 10 * 1024 * 1024; // 10 MB per file
export const ACCEPT = '.pdf,.png,.jpg,.jpeg,.webp,.heic,.heif,application/pdf,image/*';

// Browser-side check, so you get a message before a big upload starts
export function checkFile(f: { name: string; size: number }) {
  if (!/\.(pdf|png|jpe?g|webp|heic|heif)$/i.test(f.name)) return 'Use a PDF or a photo (JPG, PNG, WEBP or HEIC).';
  if (f.size === 0) return 'That file is empty.';
  if (f.size > MAX_BYTES) return 'That file is over 10 MB. Try a smaller photo or a PDF.';
  return '';
}

// Server-side: work out the real type from the first bytes of the file rather than trusting its name
export function sniffMime(b: Uint8Array): string | null {
  const at = (from: number, text: string) => text.split('').every((c, i) => b[from + i] === c.charCodeAt(0));
  if (at(0, '%PDF')) return 'application/pdf';
  if (b[0] === 0x89 && at(1, 'PNG')) return 'image/png';
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (at(0, 'RIFF') && at(8, 'WEBP')) return 'image/webp';
  if (at(4, 'ftyp') && ['heic', 'heix', 'heif', 'mif1'].some(t => at(8, t))) return 'image/heic';
  return null;
}

export const cleanName = (n: string) => n.replace(/[\\/\r\n]+/g, '_').slice(-120) || 'receipt';
