'use client';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { fmt } from '@/lib/ledger';
import { asideTotal } from '@/lib/tax';
import type { Aside } from '@/lib/types';

// Shown right after a payment is reconciled. The amounts are also saved to the Transfers list.
export function SetAside({ n, onClose }: { n: Aside; onClose: () => void }) {
  const total = asideTotal(n);
  const Line = ({ a, b }: { a: string; b: number }) => <div className="flex justify-between gap-3"><span>{a}</span><span>{fmt(b)}</span></div>;
  return (
    <Card className="border-primary/50 bg-primary/5">
      <CardContent className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div><div className="font-semibold">Payment received · {fmt(n.amount)}</div><div className="text-sm text-muted-foreground">{n.label}</div></div>
          <Button variant="ghost" size="sm" onClick={onClose}>Dismiss</Button>
        </div>
        <div className="max-w-sm space-y-1 text-sm">
          {n.gst > 0 && <Line a="GST for your BAS" b={n.gst} />}
          {n.tax > 0 && <Line a={`Income tax (${n.taxRate}%)`} b={n.tax} />}
          {n.super > 0 && <Line a={`Your own super (${n.superRate}%)`} b={n.super} />}
          {total > 0 && <div className="flex justify-between border-t pt-1 font-semibold"><span>Move to your tax account</span><span>{fmt(total)}</span></div>}
          {total > 0 && <Line a="Yours to spend" b={n.amount - total} />}
        </div>
        {total > 0
          ? <p className="text-sm text-muted-foreground">Added to your <Link href="/transfers" className="text-primary underline">Transfers list</Link>. Tick it off once you’ve moved the money.</p>
          : <p className="text-sm text-muted-foreground">Set your tax and super percentages in <Link href="/settings" className="text-primary underline">Settings</Link> to see how much to set aside.</p>}
      </CardContent>
    </Card>
  );
}
