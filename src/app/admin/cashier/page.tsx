"use client";

import { useMemo, useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { useAdminAuth } from "@/store/adminAuthStore";
import { ImageUploadZone } from "@/components/ui/ImageUploadZone";
import { Skeleton } from "@/components/ui/Skeleton";
import { PackagePlus, PackageCheck, Search, Plus, ShoppingCart } from "lucide-react";
import { PosTerminal } from "@/components/admin/PosTerminal";

type Conc = "EDP" | "Parfum" | "Extrait" | "EDT";
const CONCS: Conc[] = ["EDP", "EDT", "Parfum", "Extrait"];
const inputCls = "w-full bg-noir border border-gold/15 rounded-lg px-3 py-2 text-sm text-bone focus:border-gold/40 focus:outline-none transition-colors";
const labelCls = "text-[0.75rem] text-muted-text uppercase tracking-widest font-body";

export default function CashierDeskPage() {
  const staffName = useAdminAuth((s) => s.name) || "Staff";
  const brands = useQuery(api.brands.list);
  const variants = useQuery(api.variants.listAll);
  const products = useQuery(api.products.listAll);
  const log = useQuery(api.staff.recentLog);
  const addPerfume = useMutation(api.staff.addPerfume);
  const addVariant = useMutation(api.staff.addVariant);
  const restock = useMutation(api.staff.restock);

  const [tab, setTab] = useState<"pos" | "restock" | "add">("pos");
  const [toast, setToast] = useState("");
  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(""), 3000); };
  const errMsg = (e: unknown) => (e instanceof Error ? e.message.replace(/^.*Error: /, "") : "Something went wrong");

  // ── Restock ──
  const [q, setQ] = useState("");
  const [qty, setQty] = useState<Record<string, string>>({});
  const productMap = useMemo(() => Object.fromEntries((products ?? []).map((p) => [p._id, p])), [products]);
  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (variants ?? []).filter((v) => {
      const p = productMap[v.productId];
      return !term || `${p?.name ?? ""} ${p?.brandName ?? ""} ${v.sku}`.toLowerCase().includes(term);
    });
  }, [variants, productMap, q]);

  async function doRestock(id: Id<"variants">) {
    const n = parseInt(qty[id] ?? "", 10);
    try {
      await restock({ variantId: id, qty: n, staffName });
      setQty((s) => ({ ...s, [id]: "" }));
      flash(`Restocked +${n}`);
    } catch (e) { flash(errMsg(e)); }
  }

  // ── Add perfume ──
  const empty = { name: "", brandId: "", audience: "unisex" as "her" | "him" | "unisex", family: "", size: "50ml", concentration: "EDP" as Conc, price: "", stock: "0" };
  const [form, setForm] = useState(empty);
  const [images, setImages] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const set = (k: keyof typeof empty, v: string) => setForm((f) => ({ ...f, [k]: v }));

  // Optional: add a size to an existing perfume instead of creating a new one
  const [existingId, setExistingId] = useState("");

  async function submitPerfume(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      if (existingId) {
        await addVariant({
          productId: existingId as Id<"products">,
          size: form.size, concentration: form.concentration,
          price: parseFloat(form.price) || 0, stock: parseInt(form.stock, 10) || 0, staffName,
        });
        flash("Size added to existing perfume");
      } else {
        if (!form.brandId) { flash("Select a brand"); setSaving(false); return; }
        await addPerfume({
          name: form.name, brandId: form.brandId as Id<"brands">, audience: form.audience, family: form.family,
          images, size: form.size, concentration: form.concentration,
          price: parseFloat(form.price) || 0, stock: parseInt(form.stock, 10) || 0, staffName,
        });
        flash(`${form.name} added`);
      }
      setForm(empty); setImages([]); setExistingId("");
    } catch (err) { flash(errMsg(err)); }
    finally { setSaving(false); }
  }

  const tabBtn = (t: "pos" | "restock" | "add", label: string, Icon: React.ElementType) => (
    <button
      onClick={() => setTab(t)}
      className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-body transition-all cursor-pointer ${tab === t ? "bg-gold text-noir" : "border border-gold/20 text-muted-text hover:text-bone"}`}
    >
      <Icon size={13} /> {label}
    </button>
  );

  return (
    <div className="flex flex-col gap-6 max-w-5xl min-w-0">
      <div>
        <h1 className="font-display text-2xl text-bone">Cashier Desk</h1>
        <p className="text-sm text-muted-text font-body mt-1">Signed in as {staffName}. Add new perfumes and restock existing ones.</p>
      </div>

      {toast && <div className="fixed top-4 right-4 z-[60] px-4 py-2 rounded-lg bg-gold text-noir text-sm font-body shadow-xl">{toast}</div>}

      <div className="flex flex-wrap gap-2">{tabBtn("pos", "POS", ShoppingCart)}{tabBtn("restock", "Restock", PackageCheck)}{tabBtn("add", "Add perfume", PackagePlus)}</div>

      {tab === "pos" ? (
        <PosTerminal staffName={staffName} />
      ) : tab === "restock" ? (
        <>
          <div className="relative">
            <Search size={13} className="absolute left-3.5 top-3 text-muted-text pointer-events-none" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search perfume, brand or SKU…" className={inputCls + " pl-9"} />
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
                  return (
                    <li key={v._id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                      <div className="flex-1 min-w-[180px]">
                        <p className="text-sm text-bone font-body">{p?.name ?? "—"} <span className="text-muted-text text-xs">· {p?.brandName}</span></p>
                        <p className="text-[0.75rem] text-muted-text font-mono">{v.size} {v.concentration} · {v.sku}</p>
                      </div>
                      <span className={`font-mono text-sm w-16 text-right ${v.stock <= 5 ? "text-dusty-rose" : "text-bone"}`}>{v.stock} in stock</span>
                      <input
                        type="number" min={1} inputMode="numeric" value={qty[v._id] ?? ""}
                        onChange={(e) => setQty((s) => ({ ...s, [v._id]: e.target.value }))}
                        onKeyDown={(e) => { if (e.key === "Enter") doRestock(v._id); }}
                        placeholder="Qty" className={inputCls + " !w-20"}
                      />
                      <button
                        onClick={() => doRestock(v._id)}
                        disabled={!(parseInt(qty[v._id] ?? "", 10) > 0)}
                        className="flex items-center gap-1 px-3 py-2 rounded-lg bg-gold text-noir text-xs font-body disabled:opacity-30 cursor-pointer"
                      >
                        <Plus size={12} /> Restock
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </>
      ) : (
        <form onSubmit={submitPerfume} className="p-5 rounded-xl border border-gold/10 bg-white/[0.02] flex flex-col gap-5">
          <div className="flex flex-col gap-1.5">
            <label className={labelCls}>Add to existing perfume (optional — for a new size)</label>
            <select value={existingId} onChange={(e) => setExistingId(e.target.value)} className={inputCls}>
              <option value="">— New perfume —</option>
              {(products ?? []).map((p) => <option key={p._id} value={p._id}>{p.name} ({p.brandName})</option>)}
            </select>
          </div>

          {!existingId && (
            <>
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className={labelCls}>Perfume name *</label>
                  <input required value={form.name} onChange={(e) => set("name", e.target.value)} className={inputCls} placeholder="Oud Noir" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className={labelCls}>Brand *</label>
                  <select required value={form.brandId} onChange={(e) => set("brandId", e.target.value)} className={inputCls}>
                    <option value="">Select brand</option>
                    {(brands ?? []).map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className={labelCls}>For</label>
                  <select value={form.audience} onChange={(e) => set("audience", e.target.value)} className={inputCls}>
                    <option value="unisex">Unisex</option><option value="her">Her</option><option value="him">Him</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className={labelCls}>Fragrance family</label>
                  <input value={form.family} onChange={(e) => set("family", e.target.value)} className={inputCls} placeholder="Woody, Floral, Oriental…" />
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className={labelCls}>Photo (optional)</label>
                <ImageUploadZone images={images} onChange={setImages} />
              </div>
            </>
          )}

          <div className="grid sm:grid-cols-4 gap-3">
            <div className="flex flex-col gap-1.5">
              <label className={labelCls}>Size *</label>
              <input required value={form.size} onChange={(e) => set("size", e.target.value)} className={inputCls} placeholder="50ml" />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className={labelCls}>Concentration</label>
              <select value={form.concentration} onChange={(e) => set("concentration", e.target.value)} className={inputCls}>
                {CONCS.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className={labelCls}>Price *</label>
              <input required type="number" min={0} step="0.01" value={form.price} onChange={(e) => set("price", e.target.value)} className={inputCls} />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className={labelCls}>Opening stock</label>
              <input type="number" min={0} value={form.stock} onChange={(e) => set("stock", e.target.value)} className={inputCls} />
            </div>
          </div>

          <button disabled={saving} className="self-start px-6 py-2.5 rounded-lg bg-gold text-noir text-sm font-body hover:opacity-90 disabled:opacity-50 cursor-pointer">
            {saving ? "Saving…" : existingId ? "Add size" : "Add perfume"}
          </button>
        </form>
      )}

      <div>
        <h2 className="font-display text-base text-bone mb-3">Recent activity</h2>
        <ul className="rounded-2xl border border-gold/10 divide-y divide-gold/5">
          {(log ?? []).length === 0 && <li className="px-4 py-4 text-xs text-muted-text font-body">Nothing yet</li>}
          {(log ?? []).map((l) => (
            <li key={l._id} className="px-4 py-2.5 text-xs font-body text-bone/80 flex gap-2">
              <span className="text-gold font-mono">{l.kind === "new" ? "NEW" : l.kind === "sale" ? "SALE " + l.delta : "+" + l.delta}</span>
              <span className="flex-1">{l.productName} · {l.label}{l.kind === "new" ? ` (opening ${l.delta})` : ""}</span>
              <span className="text-muted-text">{l.staffName}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
