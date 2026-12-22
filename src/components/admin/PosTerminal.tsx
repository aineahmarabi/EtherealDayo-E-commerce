"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatPrice } from "@/lib/utils";
import { Plus, Minus, X, ShoppingCart, Receipt, Printer, Pause, Play, Trash2, ScanLine } from "lucide-react";

type Pay = "Cash" | "M-Pesa" | "Card";
type Cart = Record<string, number>;
type Held = { id: number; cart: Cart; buyer: string; at: number };
type ReceiptLine = { name: string; size: string; concentration: string; qty: number; price: number };
type ReceiptData = {
  number: string; subtotal: number; discount: number; total: number; change: number;
  paymentMethod: string; tendered?: number; customerName: string; staffName: string; at: number; lines: ReceiptLine[];
};

const MAX_PERCENT = 30; // keep in sync with convex/staff.ts
const inputCls = "w-full bg-noir border border-gold/15 rounded-lg px-3 py-2 text-sm text-bone focus:border-gold/40 focus:outline-none transition-colors";
const labelCls = "text-[0.75rem] text-muted-text uppercase tracking-widest font-body";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string));

function printReceipt(r: ReceiptData) {
  const w = window.open("", "_blank", "width=380,height=640");
  if (!w) return;
  const rows = r.lines
    .map((l) => `<tr><td>${esc(l.name)}<br><small>${esc(l.size)} ${esc(l.concentration)} &times; ${l.qty}</small></td><td style="text-align:right">${esc(formatPrice(l.price * l.qty))}</td></tr>`)
    .join("");
  w.document.write(`<!doctype html><html><head><title>${esc(r.number)}</title><meta charset="utf-8">
<style>body{font-family:monospace;font-size:12px;width:300px;margin:12px auto;color:#000}h1{font-size:16px;text-align:center;margin:0}
p{margin:2px 0;text-align:center}table{width:100%;border-collapse:collapse;margin:8px 0}td{padding:3px 0;vertical-align:top}
hr{border:0;border-top:1px dashed #000}.r{display:flex;justify-content:space-between}small{color:#444}</style></head><body>
<h1>ETHEREAL DAYO</h1><p>Maison de Parfum</p><hr>
<p>Receipt ${esc(r.number)}</p><p>${esc(new Date(r.at).toLocaleString())}</p><p>Served by ${esc(r.staffName)}</p>
${r.customerName ? `<p>${esc(r.customerName)}</p>` : ""}<hr>
<table>${rows}</table><hr>
<div class="r"><span>Subtotal</span><span>${esc(formatPrice(r.subtotal))}</span></div>
${r.discount > 0 ? `<div class="r"><span>Discount</span><span>-${esc(formatPrice(r.discount))}</span></div>` : ""}
<div class="r"><strong>TOTAL</strong><strong>${esc(formatPrice(r.total))}</strong></div>
<div class="r"><span>Paid by</span><span>${esc(r.paymentMethod)}</span></div>
${r.paymentMethod === "Cash" && r.tendered != null ? `<div class="r"><span>Cash</span><span>${esc(formatPrice(r.tendered))}</span></div><div class="r"><span>Change</span><span>${esc(formatPrice(r.change))}</span></div>` : ""}
<hr><p>Thank you for shopping with us</p>
<script>window.onload=function(){window.print()}</script></body></html>`);
  w.document.close();
}

export function PosTerminal({ staffName }: { staffName: string }) {
  const variants = useQuery(api.variants.listAll);
  const products = useQuery(api.products.listAll);
  const posSale = useMutation(api.staff.posSale);

  const [since] = useState(() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); });
  const shift = useQuery(api.staff.posToday, { since, staffName });

  const [pq, setPq] = useState("");
  const [brand, setBrand] = useState("All");
  const [cart, setCart] = useState<Cart>({});
  const [held, setHeld] = useState<Held[]>([]);
  const [pay, setPay] = useState<Pay>("Cash");
  const [tendered, setTendered] = useState("");
  const [buyer, setBuyer] = useState("");
  const [discType, setDiscType] = useState<"percent" | "fixed">("percent");
  const [discVal, setDiscVal] = useState("");
  const [selling, setSelling] = useState(false);
  const [msg, setMsg] = useState("");
  const [sheet, setSheet] = useState(false); // mobile: sale panel as full-screen sheet
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(""), 3000); };
  const errMsg = (e: unknown) => (e instanceof Error ? e.message.replace(/^.*Error: /, "") : "Something went wrong");

  const productMap = useMemo(() => Object.fromEntries((products ?? []).map((p) => [p._id, p])), [products]);
  const variantMap = useMemo(() => Object.fromEntries((variants ?? []).map((v) => [v._id, v])), [variants]);
  const brandNames = useMemo(() => ["All", ...Array.from(new Set((products ?? []).map((p) => p.brandName))).sort()], [products]);

  const rows = useMemo(() => {
    const term = pq.trim().toLowerCase();
    return (variants ?? []).filter((v) => {
      const p = productMap[v.productId];
      if (brand !== "All" && p?.brandName !== brand) return false;
      return !term || `${p?.name ?? ""} ${p?.brandName ?? ""} ${v.sku}`.toLowerCase().includes(term);
    }).slice(0, 60);
  }, [variants, productMap, pq, brand]);

  const lines = Object.entries(cart).map(([id, n]) => ({ id, n, v: variantMap[id] })).filter((l) => l.v);
  const subtotal = lines.reduce((s, l) => s + l.v.price * l.n, 0);
  const dv = parseFloat(discVal) || 0;
  const discount = discType === "percent" ? Math.round((subtotal * dv) / 100) : Math.round(dv);
  const discountTooHigh = discType === "percent" ? dv > MAX_PERCENT : dv > subtotal * (MAX_PERCENT / 100);
  const total = Math.max(0, subtotal - discount);
  const tenderedNum = parseFloat(tendered) || 0;
  const change = tenderedNum - total;
  const canSell = lines.length > 0 && !selling && !discountTooHigh && (pay !== "Cash" || tenderedNum >= total);

  // Drop cart lines whose variant vanished
  useEffect(() => { searchRef.current?.focus(); }, []);

  function add(id: string) {
    const v = variantMap[id];
    if (!v) return;
    setCart((c) => {
      const next = (c[id] ?? 0) + 1;
      if (next > v.stock) { flash(`Only ${v.stock} in stock`); return c; }
      return { ...c, [id]: next };
    });
  }
  function bump(id: string, d: number) {
    const v = variantMap[id];
    setCart((c) => {
      const next = (c[id] ?? 0) + d;
      if (next <= 0) { const rest = { ...c }; delete rest[id]; return rest; }
      if (v && next > v.stock) { flash(`Only ${v.stock} in stock`); return c; }
      return { ...c, [id]: next };
    });
  }
  function clearSale() { setCart({}); setTendered(""); setBuyer(""); setDiscVal(""); setPay("Cash"); }

  // Scanner / Enter: exact SKU wins, otherwise a single match
  function onSearchEnter() {
    const term = pq.trim().toLowerCase();
    if (!term) return;
    const exact = (variants ?? []).find((v) => v.sku.toLowerCase() === term);
    const target = exact ?? (rows.length === 1 ? rows[0] : undefined);
    if (target) { add(target._id); setPq(""); }
    else flash(rows.length === 0 ? "No match" : "Several matches — tap the one you want");
  }

  function hold() {
    if (lines.length === 0) return;
    setHeld((h) => [...h, { id: Date.now(), cart, buyer, at: Date.now() }]);
    clearSale();
    flash("Sale held");
  }
  function recall(h: Held) {
    if (lines.length > 0) { flash("Hold or clear the current sale first"); return; }
    setCart(h.cart); setBuyer(h.buyer);
    setHeld((x) => x.filter((y) => y.id !== h.id));
  }

  async function complete() {
    if (!canSell) return;
    setSelling(true);
    try {
      const res = await posSale({
        items: lines.map((l) => ({ variantId: l.id as Id<"variants">, qty: l.n })),
        paymentMethod: pay,
        discountType: dv > 0 ? discType : undefined,
        discountValue: dv > 0 ? dv : undefined,
        amountTendered: pay === "Cash" ? tenderedNum : undefined,
        customerName: buyer || undefined,
        staffName,
      });
      const r: ReceiptData = {
        ...res, tendered: pay === "Cash" ? tenderedNum : undefined,
        customerName: buyer, staffName,
      };
      setReceipt(r);
      clearSale();
      setSheet(false);
      searchRef.current?.focus();
    } catch (e) { flash(errMsg(e)); }
    finally { setSelling(false); }
  }

  const quickCash = useMemo(() => {
    const opts = new Set<number>([total]);
    for (const step of [500, 1000, 2000, 5000]) opts.add(Math.ceil(total / step) * step);
    return Array.from(opts).filter((n) => n > 0).slice(0, 4);
  }, [total]);

  return (
    <div className="flex flex-col gap-5 min-w-0 pb-24 lg:pb-0">
      {msg && <div className="fixed top-4 right-4 z-[60] px-4 py-2 rounded-lg bg-gold text-noir text-sm font-body shadow-xl">{msg}</div>}

      {/* Shift summary */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          ["Sales today", String(shift?.count ?? 0)],
          ["Takings", formatPrice(shift?.total ?? 0)],
          ["Cash", formatPrice(shift?.byMethod.Cash ?? 0)],
          ["M-Pesa", formatPrice(shift?.byMethod["M-Pesa"] ?? 0)],
          ["Card", formatPrice(shift?.byMethod.Card ?? 0)],
        ].map(([k, val]) => (
          <div key={k} className="p-3 rounded-xl border border-gold/10 bg-white/[0.02]">
            <p className={labelCls}>{k}</p>
            <p className="font-display text-base text-bone mt-1">{val}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-5 items-start">
        {/* Catalogue */}
        <div className="flex flex-col gap-3 min-w-0">
          <div className="relative">
            <ScanLine size={14} className="absolute left-3.5 top-3 text-gold pointer-events-none" />
            <input
              ref={searchRef} value={pq} onChange={(e) => setPq(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") onSearchEnter(); }}
              placeholder="Scan barcode / SKU, or search perfume or brand…" className={inputCls + " pl-9"}
            />
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {brandNames.map((b) => (
              <button key={b} onClick={() => setBrand(b)} className={`shrink-0 px-3 py-1.5 rounded-full text-[0.8125rem] font-body cursor-pointer ${brand === b ? "bg-gold text-noir" : "border border-gold/20 text-muted-text hover:text-bone"}`}>{b}</button>
            ))}
          </div>
          <div className="rounded-2xl border border-gold/10 overflow-hidden">
            {variants === undefined || products === undefined ? (
              <div className="p-6 flex flex-col gap-3">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
            ) : rows.length === 0 ? (
              <div className="py-12 text-center text-muted-text font-body">No perfumes found</div>
            ) : (
              <ul className="divide-y divide-gold/5">
                {rows.map((v) => {
                  const p = productMap[v.productId];
                  const out = v.stock <= 0;
                  const inCart = cart[v._id] ?? 0;
                  return (
                    <li key={v._id}>
                      <button disabled={out} onClick={() => add(v._id)}
                        className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-bordeaux-deep/10 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-bone font-body truncate">{p?.name ?? "—"} <span className="text-muted-text text-xs">· {p?.brandName}</span></p>
                          <p className="text-[0.75rem] text-muted-text font-mono">{v.size} {v.concentration} · {out ? "Out of stock" : `${v.stock} in stock`}</p>
                        </div>
                        {inCart > 0 && <span className="text-[0.75rem] px-2 py-0.5 rounded-full bg-gold/20 text-gold font-mono">×{inCart}</span>}
                        <span className="text-sm text-gold font-mono">{formatPrice(v.price)}</span>
                        <Plus size={14} className="text-gold" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {shift && shift.recent.length > 0 && (
            <div>
              <h3 className="font-display text-sm text-bone mb-2">Your recent sales</h3>
              <ul className="rounded-2xl border border-gold/10 divide-y divide-gold/5">
                {shift.recent.map((s) => (
                  <li key={s.number} className="px-4 py-2.5 text-xs font-body flex items-center gap-3">
                    <span className="text-gold font-mono">{s.number}</span>
                    <span className="flex-1 text-bone/80">{new Date(s.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} · {s.paymentMethod}</span>
                    <span className="text-bone font-mono">{formatPrice(s.total)}</span>
                    <button
                      title="Reprint receipt"
                      className="text-muted-text hover:text-gold cursor-pointer"
                      onClick={() => printReceipt({
                        number: s.number, subtotal: s.subtotal, discount: s.discount, total: s.total, change: 0,
                        paymentMethod: s.paymentMethod, customerName: s.customerName === "Walk-in customer" ? "" : s.customerName,
                        staffName, at: s.at,
                        lines: s.lines.map((l) => ({ name: l.productName, size: l.size, concentration: l.concentration, qty: l.qty, price: l.price })),
                      })}
                    ><Printer size={13} /></button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Sale panel */}
        <div
          className={`${sheet ? "fixed inset-0 z-[65] flex overflow-y-auto overscroll-contain bg-noir" : "hidden lg:flex"} flex-col gap-4 p-4 sm:p-5 border border-gold/15 min-w-0 lg:inset-auto lg:z-auto lg:overflow-visible lg:rounded-xl lg:bg-white/[0.02] lg:sticky lg:top-4`}
        >
          <button onClick={() => setSheet(false)} className="lg:hidden self-start flex items-center gap-1.5 text-xs text-gold font-body cursor-pointer py-1">
            <X size={14} /> Back to catalogue
          </button>
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base text-bone flex items-center gap-2"><ShoppingCart size={15} className="text-gold" /> Current sale</h2>
            <div className="flex gap-3">
              <button onClick={hold} disabled={lines.length === 0} title="Hold sale" className="text-muted-text hover:text-gold disabled:opacity-30 cursor-pointer"><Pause size={14} /></button>
              <button onClick={clearSale} disabled={lines.length === 0} title="Clear sale" className="text-muted-text hover:text-dusty-rose disabled:opacity-30 cursor-pointer"><Trash2 size={14} /></button>
            </div>
          </div>

          {held.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {held.map((h, i) => (
                <button key={h.id} onClick={() => recall(h)} className="flex items-center gap-1 px-2.5 py-1 rounded-full border border-gold/30 text-[0.8125rem] text-gold font-body cursor-pointer">
                  <Play size={10} /> Held #{i + 1} ({Object.values(h.cart).reduce((a, b) => a + b, 0)})
                </button>
              ))}
            </div>
          )}

          {lines.length === 0 ? (
            <p className="text-xs text-muted-text font-body py-4 text-center">Scan or tap a perfume to add it</p>
          ) : (
            <ul className="flex flex-col gap-2.5">
              {lines.map((l) => (
                <li key={l.id} className="flex items-center gap-2 text-xs font-body">
                  <div className="flex-1 min-w-0">
                    <p className="text-bone truncate">{productMap[l.v.productId]?.name}</p>
                    <p className="text-muted-text font-mono">{l.v.size} {l.v.concentration} · {formatPrice(l.v.price)}</p>
                  </div>
                  <button onClick={() => bump(l.id, -1)} className="w-8 h-8 sm:w-6 sm:h-6 rounded border border-gold/20 flex items-center justify-center text-bone/70 cursor-pointer"><Minus size={10} /></button>
                  <span className="w-5 text-center text-bone font-mono">{l.n}</span>
                  <button onClick={() => bump(l.id, 1)} className="w-8 h-8 sm:w-6 sm:h-6 rounded border border-gold/20 flex items-center justify-center text-bone/70 cursor-pointer"><Plus size={10} /></button>
                  <button onClick={() => bump(l.id, -l.n)} className="text-muted-text hover:text-dusty-rose cursor-pointer"><X size={12} /></button>
                </li>
              ))}
            </ul>
          )}

          <div className="flex flex-col gap-1.5">
            <label className={labelCls}>Discount (max {MAX_PERCENT}%)</label>
            <div className="flex gap-2">
              <select value={discType} onChange={(e) => setDiscType(e.target.value as "percent" | "fixed")} className={inputCls + " !w-24"}>
                <option value="percent">%</option><option value="fixed">KES</option>
              </select>
              <input type="number" min={0} value={discVal} onChange={(e) => setDiscVal(e.target.value)} className={inputCls} placeholder="0" />
            </div>
            {discountTooHigh && <span className="text-xs text-dusty-rose font-body">Above the {MAX_PERCENT}% limit — ask the owner</span>}
          </div>

          <div className="flex flex-col gap-1 border-t border-gold/10 pt-3 text-xs font-body">
            <div className="flex justify-between text-muted-text"><span>Subtotal</span><span className="font-mono">{formatPrice(subtotal)}</span></div>
            {discount > 0 && !discountTooHigh && <div className="flex justify-between text-gold"><span>Discount</span><span className="font-mono">-{formatPrice(discount)}</span></div>}
            <div className="flex justify-between items-center mt-1">
              <span className="text-muted-text uppercase tracking-widest text-[0.75rem]">Total</span>
              <span className="font-display text-xl text-bone">{formatPrice(total)}</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {(["Cash", "M-Pesa", "Card"] as Pay[]).map((m) => (
              <button key={m} onClick={() => setPay(m)} className={`py-2 rounded-lg text-xs font-body cursor-pointer ${pay === m ? "bg-gold text-noir" : "border border-gold/20 text-muted-text hover:text-bone"}`}>{m}</button>
            ))}
          </div>

          {pay === "Cash" && (
            <div className="flex flex-col gap-2">
              <label className={labelCls}>Cash received</label>
              <input type="number" min={0} inputMode="decimal" value={tendered} onChange={(e) => setTendered(e.target.value)} className={inputCls} />
              <div className="flex flex-wrap gap-1.5">
                {quickCash.map((n) => (
                  <button key={n} onClick={() => setTendered(String(n))} className="px-2.5 py-1 rounded-md border border-gold/20 text-[0.8125rem] text-bone/80 hover:border-gold/50 font-mono cursor-pointer">{n === total ? "Exact" : formatPrice(n)}</button>
                ))}
              </div>
              {tendered !== "" && (
                <span className={`text-sm font-body ${change < 0 ? "text-dusty-rose" : "text-gold"}`}>
                  {change < 0 ? `Short by ${formatPrice(-change)}` : `Change due ${formatPrice(change)}`}
                </span>
              )}
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label className={labelCls}>Customer name (optional)</label>
            <input value={buyer} onChange={(e) => setBuyer(e.target.value)} className={inputCls} placeholder="Walk-in customer" />
          </div>

          <button onClick={complete} disabled={!canSell} className="sticky bottom-2 lg:static py-3.5 lg:py-3 rounded-lg shadow-lg lg:shadow-none bg-gold text-noir text-sm font-body hover:opacity-90 disabled:opacity-40 cursor-pointer">
            {selling ? "Processing…" : `Charge ${formatPrice(total)}`}
          </button>
        </div>
      </div>

      {/* Mobile: sticky sale bar */}
      {lines.length > 0 && (
        <button
          onClick={() => setSheet(true)}
          className="lg:hidden fixed bottom-0 inset-x-0 z-40 flex items-center justify-between gap-3 px-4 py-3.5 bg-gold text-noir font-body text-sm shadow-[0_-8px_24px_rgba(0,0,0,0.4)] cursor-pointer"
        >
          <span className="flex items-center gap-2"><ShoppingCart size={16} /> {lines.reduce((s, l) => s + l.n, 0)} item(s)</span>
          <span className="font-semibold">Review &amp; charge · {formatPrice(total)}</span>
        </button>
      )}

      {/* Receipt dialog */}
      {receipt && (
        <div className="fixed inset-0 z-[70] bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4" onClick={() => setReceipt(null)}>
          <div className="w-full sm:max-w-sm max-h-[90dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border border-gold/20 bg-noir p-5 sm:p-6 flex flex-col gap-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-2 text-gold font-display text-base"><Receipt size={16} /> Sale complete — {receipt.number}</div>
            <ul className="text-xs font-body text-bone/80 flex flex-col gap-1">
              {receipt.lines.map((l, i) => (
                <li key={i} className="flex justify-between gap-3"><span>{l.name} · {l.size} ×{l.qty}</span><span className="font-mono">{formatPrice(l.price * l.qty)}</span></li>
              ))}
            </ul>
            <div className="border-t border-gold/10 pt-3 text-sm font-body flex flex-col gap-1">
              {receipt.discount > 0 && <div className="flex justify-between text-gold"><span>Discount</span><span className="font-mono">-{formatPrice(receipt.discount)}</span></div>}
              <div className="flex justify-between text-bone"><span>Total ({receipt.paymentMethod})</span><span className="font-mono">{formatPrice(receipt.total)}</span></div>
              {receipt.paymentMethod === "Cash" && <div className="flex justify-between text-gold text-base"><span>Change</span><span className="font-mono">{formatPrice(receipt.change)}</span></div>}
            </div>
            <div className="flex gap-2">
              <button onClick={() => printReceipt(receipt)} className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg border border-gold/30 text-gold text-sm font-body cursor-pointer"><Printer size={14} /> Print</button>
              <button onClick={() => setReceipt(null)} className="flex-1 py-2.5 rounded-lg bg-gold text-noir text-sm font-body cursor-pointer">New sale</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
