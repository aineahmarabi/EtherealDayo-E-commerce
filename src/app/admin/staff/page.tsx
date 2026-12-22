"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { Skeleton } from "@/components/ui/Skeleton";
import { Trash2, UserPlus, Power } from "lucide-react";

const inputCls = "w-full bg-noir border border-gold/15 rounded-lg px-3 py-2 text-sm text-bone focus:border-gold/40 focus:outline-none transition-colors";

export default function StaffPage() {
  const staff = useQuery(api.staff.list);
  const createStaff = useMutation(api.staff.create);
  const setActive = useMutation(api.staff.setActive);
  const removeStaff = useMutation(api.staff.remove);

  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await createStaff({ name, pin });
      setName("");
      setPin("");
    } catch (err) {
      setError(err instanceof Error ? err.message.replace(/^.*Error: /, "") : "Could not add staff");
    } finally {
      setSaving(false);
    }
  }

  async function handleRemove(id: Id<"staff">, staffName: string) {
    if (!window.confirm(`Remove ${staffName}? They will no longer be able to sign in.`)) return;
    await removeStaff({ id });
  }

  return (
    <div className="flex flex-col gap-6 max-w-3xl">
      <div>
        <h1 className="font-display text-2xl text-bone">Staff</h1>
        <p className="text-sm text-muted-text font-body mt-1">
          Cashiers sign in with their own 4–5 digit PIN on the admin login. They can only use the Cashier Desk (add perfumes and restock).
        </p>
      </div>

      <form onSubmit={handleAdd} className="p-5 rounded-xl border border-gold/10 bg-white/[0.02] flex flex-col gap-4">
        <h2 className="font-display text-base text-bone flex items-center gap-2"><UserPlus size={15} className="text-gold" /> Add cashier</h2>
        <div className="grid sm:grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <label className="text-[0.75rem] text-muted-text uppercase tracking-widest font-body">Name</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} className={inputCls} placeholder="Wanjiru Kamau" />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-[0.75rem] text-muted-text uppercase tracking-widest font-body">PIN (4–5 digits)</label>
            <input
              required inputMode="numeric" pattern="\d{4,5}" minLength={4} maxLength={5} value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
              className={inputCls + " font-mono tracking-widest"} placeholder="•••••"
            />
          </div>
        </div>
        {error && <p className="text-xs text-dusty-rose font-body">{error}</p>}
        <button disabled={saving} className="self-start px-5 py-2 rounded-lg bg-gold text-noir text-sm font-body hover:opacity-90 disabled:opacity-50 cursor-pointer">
          {saving ? "Adding…" : "Add cashier"}
        </button>
      </form>

      <div className="rounded-2xl border border-gold/10 overflow-hidden">
        {staff === undefined ? (
          <div className="p-6 flex flex-col gap-3">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
        ) : staff.length === 0 ? (
          <div className="py-12 text-center text-muted-text font-body">No staff yet</div>
        ) : (
          <ul className="divide-y divide-gold/5">
            {staff.map((m) => (
              <li key={m._id} className="flex items-center gap-4 px-4 py-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-bone font-body">{m.name}</p>
                  <p className="text-[0.75rem] text-muted-text font-body uppercase tracking-widest">
                    Cashier · PIN <span className="font-mono">{m.pin}</span> · {m.isActive ? "Active" : "Disabled"}
                  </p>
                </div>
                <button
                  onClick={() => setActive({ id: m._id, isActive: !m.isActive })}
                  title={m.isActive ? "Disable" : "Enable"}
                  className={`cursor-pointer transition-colors ${m.isActive ? "text-gold" : "text-muted-text"} hover:text-bone`}
                >
                  <Power size={15} />
                </button>
                <button onClick={() => handleRemove(m._id, m.name)} title="Remove" className="cursor-pointer text-muted-text hover:text-dusty-rose transition-colors">
                  <Trash2 size={15} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
