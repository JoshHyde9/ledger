"use client";
import Link from "next/link";
import { type ChangeEvent, useState } from "react";
import { Field, Page } from "@/components/form-bits";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { addDays, fmt, gst, status, today, useLedger } from "@/lib/ledger";
import { ACCEPT, checkFile } from "@/lib/receipts";
import type { Tx } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ReceiptDropzone } from "./ReceiptDropzone";

type Filter = "all" | "todo" | "ready";
const tabs: [Filter, string][] = [
  ["all", "All"],
  ["todo", "Needs evidence"],
  ["ready", "Claim-ready"],
];

// Add or remove the receipt files kept for one purchase
function ReceiptCell({ t }: { t: Tx }) {
  const { A } = useLedger(),
    [msg, setMsg] = useState(""),
    [busy, setBusy] = useState(false);
  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const bad = checkFile(file);
    if (bad) {
      setMsg(bad);
      return;
    }
    setMsg("");
    setBusy(true);
    await A.uploadReceipt(t.id, file);
    setBusy(false);
  };
  return (
    <div className="space-y-1">
      {t.receipts?.map((r) => (
        <div key={r.id} className="flex items-center gap-1 text-sm">
          <a
            href={`/api/receipts/${r.id}`}
            target="_blank"
            rel="noreferrer"
            className="max-w-40 truncate text-primary hover:underline"
          >
            {r.name}
          </a>
          <Button
            variant="ghost"
            size="sm"
            aria-label={`Remove ${r.name}`}
            onClick={() =>
              confirm(
                "Remove this receipt? You need to keep business records for at least 5 years.",
              ) && A.deleteReceipt(r.id)
            }
          >
            ✕
          </Button>
        </div>
      ))}
      <label
        className={cn(
          buttonVariants({ variant: "outline", size: "sm" }),
          "cursor-pointer",
        )}
      >
        {busy
          ? "Uploading…"
          : t.receipts?.length
            ? "Add another"
            : "Add receipt"}
        <input type="file" hidden accept={ACCEPT} onChange={pick} />
      </label>
      {msg && <div className="text-xs text-destructive">{msg}</div>}
    </div>
  );
}

// A purchase is claim-ready once it has a receipt or tax invoice AND is matched to a bank statement line
export function PurchasesView() {
  const { S, A } = useLedger(),
    [f, setF] = useState<Filter>("all");
  const blank = () => ({
    party: "",
    desc: "",
    date: today(),
    due: addDays(14),
    amt: "",
    gst: true,
  });
  const [form, setForm] = useState(blank),
    [file, setFile] = useState<File | null>(null),
    [fileKey, setFileKey] = useState(0),
    [err, setErr] = useState("");

  const set =
    (k: "party" | "desc" | "date" | "due" | "amt") =>
    (e: ChangeEvent<HTMLInputElement>) =>
      setForm({ ...form, [k]: e.target.value });

  const bills = S.tx.filter((t) => t.type === "bill");
  const stmt = (t: Tx) => S.bank.find((b) => b.txId === t.id && b.st === "rec");
  const hasReceipt = (t: Tx) => !!t.receipts?.length;
  const ready = (t: Tx) => hasReceipt(t) && !!stmt(t);
  const rows = bills
    .filter((t) => f === "all" || (f === "ready") === ready(t))
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  const evidence = (t: Tx) =>
    ready(t) ? (
      <Badge variant="success">Claim-ready</Badge>
    ) : !hasReceipt(t) ? (
      <Badge variant="destructive">Receipt missing</Badge>
    ) : !t.paid ? (
      <Badge variant="secondary">Awaiting payment</Badge>
    ) : (
      <Badge variant="warning">Not matched to bank</Badge>
    );

  const save = () => {
    const amt = parseFloat(form.amt);
    if (!form.party.trim() || !(amt > 0) || !form.date) {
      setErr("Please enter a supplier, date and amount.");
      return;
    }
    const bad = file ? checkFile(file) : "";
    if (bad) {
      setErr(bad);
      return;
    }
    A.addPurchase(
      {
        type: "bill",
        party: form.party.trim(),
        desc: form.desc,
        date: form.date,
        due: form.due,
        amt,
        gst: form.gst,
      },
      file ?? undefined,
    );
    setForm(blank());
    setFile(null);
    setFileKey((k) => k + 1);
    setErr("");
  };

  return (
    <Page title="Purchases">
      <Card className="border-primary/40 bg-primary/5">
        <CardContent className="space-y-2 text-sm">
          <div className="font-semibold">What you need to claim a purchase</div>
          <ol className="list-decimal space-y-1 pl-5">
            <li>
              <b>The receipt or tax invoice.</b> A clear photo or PDF is fine.
              For GST credits you need a tax invoice on purchases over $82.50.
            </li>
            <li>
              <b>The bank statement line</b> showing you paid it. Ledger links
              it when you reconcile the payment on the{" "}
              <Link href="/bank" className="text-primary underline">
                Bank
              </Link>{" "}
              tab.
            </li>
          </ol>
          <p className="text-muted-foreground">
            Keep your records for at least 5 years. Keep business and private
            spending separate. See the ATO’s{" "}
            <a
              className="text-primary underline"
              target="_blank"
              rel="noreferrer"
              href="https://www.ato.gov.au/businesses-and-organisations/preparing-lodging-and-paying/record-keeping-for-business/detailed-business-record-keeping-requirements/running-your-business-records/banking-records"
            >
              banking records guide
            </a>
            . This is a general guide, so check your records with your tax
            agent.
          </p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3">
        {[
          [
            "Claim-ready",
            bills.filter(ready).length,
            "text-emerald-600 dark:text-emerald-400",
          ],
          [
            "Receipt missing",
            bills.filter((t) => !hasReceipt(t)).length,
            "text-destructive",
          ],
          [
            "Paid, not matched to bank",
            bills.filter((t) => t.paid && !stmt(t)).length,
            "text-amber-600 dark:text-amber-400",
          ],
        ].map(([l, n, c]) => (
          <Card key={String(l)} className="gap-1 py-4">
            <CardContent>
              <div className="text-sm text-muted-foreground">{l}</div>
              <div className={cn("text-2xl font-semibold", Number(n) ? c : "")}>
                {n}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>New purchase</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-6 p-6 md:grid-cols-2">
          <Field l="Supplier">
            <Input value={form.party} onChange={set("party")} />
          </Field>
          <Field l="Description">
            <Input value={form.desc} onChange={set("desc")} />
          </Field>
          <Field l="Date">
            <Input type="date" value={form.date} onChange={set("date")} />
          </Field>
          <Field l="Due date">
            <Input type="date" value={form.due} onChange={set("due")} />
          </Field>

          <div className="space-y-3">
            <Field className="space-y-2" l="Total (AUD)">
              <div>
                <div className="flex">
                  <div className="flex items-center rounded-l-md border border-r-0 bg-muted px-4 text-sm">
                    $
                  </div>

                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    className="rounded-l-none"
                    value={form.amt}
                    onChange={set("amt")}
                  />
                </div>
              </div>
            </Field>

            <div className="flex items-center space-x-2">
              <Checkbox
                className="cursor-pointer"
                checked={form.gst}
                onCheckedChange={(v) => setForm({ ...form, gst: v === true })}
              />
              <Label
                className="cursor-pointer text-sm font-normal"
                onClick={() => setForm({ ...form, gst: !form.gst })}
              >
                Include 10% GST
              </Label>
            </div>

            {form.gst && (
              <div className="space-y-2 rounded-md bg-muted/50 p-3 text-sm">
                <div className="flex justify-between text-muted-foreground">
                  <span>Subtotal</span>
                  <span>${(Number(form.amt) / 1.1).toFixed(2)}</span>
                </div>

                <div className="flex justify-between text-muted-foreground">
                  <span>GST (10%)</span>
                  <span>{(Number(form.amt) / 11).toFixed(2)}</span>
                </div>

                <div className="flex justify-between border-t pt-2 font-semibold">
                  <span>Total</span>
                  <span>${Number(form.amt).toFixed(2)}</span>
                </div>
              </div>
            )}
          </div>

          <Field
            className="flex flex-col space-y-2 items-center"
            l="Receipt or tax invoice (optional)"
          >
            <ReceiptDropzone file={file} onChangeAction={setFile} />
          </Field>
        </CardContent>

        <CardFooter className="flex justify-end gap-3 border-t p-6">
          <Button type="button" variant="outline">
            Cancel
          </Button>

          <Button type="submit" onClick={() => save()}>
            Add Purchase
          </Button>
        </CardFooter>
      </Card>

      <fieldset className="flex flex-wrap gap-2" aria-label="Filter purchases">
        {tabs.map(([k, l]) => (
          <Button
            key={k}
            size="sm"
            variant={f === k ? "default" : "outline"}
            aria-pressed={f === k}
            onClick={() => setF(k)}
          >
            {l} (
            {
              bills.filter((t) => k === "all" || (k === "ready") === ready(t))
                .length
            }
            )
          </Button>
        ))}
      </fieldset>

      <Card>
        <CardContent>
          {rows.length ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ref</TableHead>
                  <TableHead>Supplier</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">GST</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead>Receipt / tax invoice</TableHead>
                  <TableHead>Bank statement</TableHead>
                  <TableHead>Evidence</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((t) => {
                  const s = status(t),
                    b = stmt(t);
                  return (
                    <TableRow key={t.id} className="align-top">
                      <TableCell>{t.ref}</TableCell>
                      <TableCell>{t.party}</TableCell>
                      <TableCell>{t.desc}</TableCell>
                      <TableCell>{t.date}</TableCell>
                      <TableCell className="text-right">
                        {t.gst ? fmt(gst(t)) : "—"}
                      </TableCell>
                      <TableCell className="text-right">{fmt(t.amt)}</TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            s === "Paid"
                              ? "success"
                              : s === "Overdue"
                                ? "destructive"
                                : "warning"
                          }
                        >
                          {s}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <ReceiptCell t={t} />
                      </TableCell>
                      <TableCell>
                        {b ? (
                          <span className="text-sm">
                            {b.date} · {fmt(Math.abs(b.amt))}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">
                            Not matched
                          </span>
                        )}
                      </TableCell>
                      <TableCell>{evidence(t)}</TableCell>
                      <TableCell className="text-right">
                        {!t.paid && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => A.pay(t.id)}
                          >
                            Mark paid
                          </Button>
                        )}{" "}
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label="Delete"
                          onClick={() =>
                            confirm(
                              hasReceipt(t)
                                ? `Delete this purchase and its ${t.receipts?.length} receipt file(s)? You need to keep business records for at least 5 years.`
                                : "Delete this entry?",
                            ) && A.del(t.id)
                          }
                        >
                          ✕
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          ) : (
            <p className="p-4 text-center text-muted-foreground">
              {bills.length
                ? "No purchases match this filter."
                : "No purchases yet. Add one above, then attach its receipt."}
            </p>
          )}
        </CardContent>
      </Card>
    </Page>
  );
}
