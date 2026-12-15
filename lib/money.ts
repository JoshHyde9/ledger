import type { Line, Tx } from "./types";

// It out here so the server can use it
export const fmt = (n: number) => n.toLocaleString("en-AU", { style: "currency", currency: "AUD" });
export const sum = <T,>(a: Array<T>, f: (t: T) => number) => a.reduce((s, t) => s + f(t), 0);
export const lineNet = (l: Line) => l.qty * l.price;
export const lineGst = (l: Line) => (l.gst ? l.qty * l.price * 0.1 : 0);
export const net = (t: Tx) => (t.lines ? sum(t.lines, lineNet) : t.gst ? t.amt / 1.1 : t.amt);
export const gst = (t: Tx) => t.amt - net(t);
