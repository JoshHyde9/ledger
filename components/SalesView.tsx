'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { InvoiceForm } from '@/components/InvoiceForm';
import { Page } from '@/components/form-bits';
import { useLedger, fmt, gst, status } from '@/lib/ledger';
import type { Tx } from '@/lib/types';

type Filter = 'all' | 'tax' | 'std';
const tabs: [Filter, string][] = [['all', 'All'], ['tax', 'Tax invoices'], ['std', 'Invoices']];

// A sale with GST is a tax invoice; a sale without GST is a standard invoice
export function SalesView() {
  const { S, A } = useLedger(), [f, setF] = useState<Filter>('all'), [editing, setEditing] = useState<Tx | null>(null);
  const all = S.tx.filter(t => t.type === 'inv');
  const pick = (k: Filter) => all.filter(t => k === 'all' || (k === 'tax') === t.gst);
  const rows = pick(f).sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  return (
    <Page title="Sales">
      <InvoiceForm key={editing?.id ?? 'new'} editing={editing ?? undefined} onDone={() => setEditing(null)} />
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter sales">
        {tabs.map(([k, l]) => <Button key={k} size="sm" variant={f === k ? 'default' : 'outline'} aria-pressed={f === k} onClick={() => setF(k)}>{l} ({pick(k).length})</Button>)}
      </div>
      <Card>
        <CardContent>
          {rows.length ? (
            <Table>
              <TableHeader><TableRow><TableHead>Ref</TableHead><TableHead>Type</TableHead><TableHead>Customer</TableHead><TableHead>Description</TableHead><TableHead>Date</TableHead><TableHead>Due</TableHead><TableHead>Status</TableHead><TableHead className="text-right">GST</TableHead><TableHead className="text-right">Total</TableHead><TableHead /></TableRow></TableHeader>
              <TableBody>{rows.map(t => { const s = status(t); return (
                <TableRow key={t.id}>
                  <TableCell>{t.ref}</TableCell>
                  <TableCell><Badge variant={t.gst ? 'default' : 'secondary'}>{t.gst ? 'Tax invoice' : 'Invoice'}</Badge></TableCell>
                  <TableCell>{t.customer?.business ? <><div>{t.customer.business}</div>{t.party !== t.customer.business && <div className="text-xs text-muted-foreground">{t.party}</div>}</> : t.party}</TableCell><TableCell>{t.desc}</TableCell><TableCell>{t.date}</TableCell><TableCell>{t.due}</TableCell>
                  <TableCell><Badge variant={s === 'Paid' ? 'success' : s === 'Overdue' ? 'destructive' : 'warning'}>{s}</Badge></TableCell>
                  <TableCell className="text-right">{t.gst ? fmt(gst(t)) : '—'}</TableCell><TableCell className="text-right">{fmt(t.amt)}</TableCell>
                  <TableCell className="text-right">
                    <Link href={'/invoices/' + t.id} className={buttonVariants({ variant: 'outline', size: 'sm' })}>View</Link>{' '}
                    {!t.paid && <Button variant="outline" size="sm" onClick={() => { setEditing(t); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Edit</Button>}{' '}
                    {!t.paid && <Button variant="outline" size="sm" onClick={() => A.pay(t.id)}>Mark paid</Button>}{' '}
                    <Button variant="ghost" size="sm" aria-label="Delete" onClick={() => confirm('Delete this entry?') && A.del(t.id)}>✕</Button>
                  </TableCell>
                </TableRow>); })}</TableBody>
            </Table>
          ) : <p className="p-4 text-center text-muted-foreground">{all.length ? 'No sales match this filter.' : 'No sales yet. Create your first invoice above.'}</p>}
        </CardContent>
      </Card>
    </Page>
  );
}
