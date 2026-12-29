import type { BankLine, Tx } from "@/lib/types";

export const matchedLine = (bank: BankLine[], purchase: Tx) => bank.find((line) => line.txId === purchase.id && line.st === "rec");
export const hasReceipt = (purchase: Tx) => !!purchase.receipts?.length;
export const isClaimReady = (bank: BankLine[], purchase: Tx) => hasReceipt(purchase) && !!matchedLine(bank, purchase);
