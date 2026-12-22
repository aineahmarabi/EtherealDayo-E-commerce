import { query, mutation, QueryCtx } from "./_generated/server";
import { v } from "convex/values";

const DEFAULT_PIN = "14328";

async function adminPin(ctx: QueryCtx): Promise<string> {
  const stored = await ctx.db
    .query("settings")
    .withIndex("by_key", (q) => q.eq("key", "adminPin"))
    .unique();
  return stored ? String(stored.value) : DEFAULT_PIN;
}

// Single login entry: admin PIN -> owner, staff PIN -> cashier.
export const login = mutation({
  args: { pin: v.string() },
  handler: async (ctx, { pin }) => {
    if (pin === (await adminPin(ctx))) {
      return { role: "admin" as const, name: "Owner" };
    }
    const member = await ctx.db
      .query("staff")
      .withIndex("by_pin", (q) => q.eq("pin", pin))
      .first();
    if (member && member.isActive) {
      return { role: "cashier" as const, name: member.name };
    }
    return null;
  },
});

export const list = query({
  handler: async (ctx) => {
    return await ctx.db.query("staff").order("desc").collect();
  },
});

export const create = mutation({
  args: { name: v.string(), pin: v.string() },
  handler: async (ctx, { name, pin }) => {
    if (!name.trim()) throw new Error("Name is required");
    if (!/^\d{4,5}$/.test(pin)) throw new Error("PIN must be 4 or 5 digits");
    if (pin === (await adminPin(ctx))) throw new Error("That PIN is already in use");
    const clash = await ctx.db
      .query("staff")
      .withIndex("by_pin", (q) => q.eq("pin", pin))
      .first();
    if (clash) throw new Error("That PIN is already in use");
    return await ctx.db.insert("staff", {
      name: name.trim(),
      pin,
      role: "cashier",
      isActive: true,
    });
  },
});

export const setActive = mutation({
  args: { id: v.id("staff"), isActive: v.boolean() },
  handler: async (ctx, { id, isActive }) => {
    await ctx.db.patch(id, { isActive });
  },
});

export const remove = mutation({
  args: { id: v.id("staff") },
  handler: async (ctx, { id }) => {
    await ctx.db.delete(id);
  },
});

// ── Cashier stock operations ─────────────────────────────────────────────

export const restock = mutation({
  args: { variantId: v.id("variants"), qty: v.number(), staffName: v.string() },
  handler: async (ctx, { variantId, qty, staffName }) => {
    if (!Number.isInteger(qty) || qty <= 0) throw new Error("Quantity must be a positive whole number");
    const variant = await ctx.db.get(variantId);
    if (!variant) throw new Error("Variant not found");
    const product = await ctx.db.get(variant.productId);
    await ctx.db.patch(variantId, { stock: variant.stock + qty });
    await ctx.db.insert("stockLog", {
      variantId,
      productName: product?.name ?? "Unknown",
      label: `${variant.size} ${variant.concentration}`,
      delta: qty,
      kind: "restock",
      staffName,
    });
  },
});

export const addPerfume = mutation({
  args: {
    name: v.string(),
    brandId: v.id("brands"),
    audience: v.union(v.literal("her"), v.literal("him"), v.literal("unisex")),
    family: v.string(),
    images: v.array(v.string()),
    size: v.string(),
    concentration: v.union(
      v.literal("EDP"),
      v.literal("Parfum"),
      v.literal("Extrait"),
      v.literal("EDT")
    ),
    price: v.number(),
    stock: v.number(),
    staffName: v.string(),
  },
  handler: async (ctx, a) => {
    const name = a.name.trim();
    if (!name) throw new Error("Perfume name is required");
    if (a.price < 0 || a.stock < 0) throw new Error("Price and stock cannot be negative");
    const brand = await ctx.db.get(a.brandId);
    if (!brand) throw new Error("Brand not found");

    const base = name.toLowerCase().replace(/[\s\W_]+/g, "-").replace(/^-|-$/g, "");
    let slug = base;
    let n = 2;
    while (await ctx.db.query("products").withIndex("by_slug", (q) => q.eq("slug", slug)).first()) {
      slug = `${base}-${n++}`;
    }

    const productId = await ctx.db.insert("products", {
      name,
      slug,
      brandId: brand._id,
      brandName: brand.name,
      audience: a.audience,
      family: a.family.trim() || "Unspecified",
      notesTop: [],
      notesHeart: [],
      notesBase: [],
      perfumer: "",
      year: new Date().getFullYear(),
      sillage: 3,
      longevity: 3,
      intensity: 3,
      story: "",
      images: a.images,
      isBestseller: false,
      publishedAt: Date.now(),
      status: "active",
    });
    const sku = `${brand.slug.slice(0, 3).toUpperCase()}-${slug.slice(0, 6).toUpperCase()}-${a.size.replace(/\W/g, "").toUpperCase()}-${a.concentration}`;
    const variantId = await ctx.db.insert("variants", {
      productId,
      size: a.size,
      concentration: a.concentration,
      price: a.price,
      sku,
      stock: a.stock,
    });
    await ctx.db.insert("stockLog", {
      variantId,
      productName: name,
      label: `${a.size} ${a.concentration}`,
      delta: a.stock,
      kind: "new",
      staffName: a.staffName,
    });
    return productId;
  },
});

// Add another size/concentration to an existing perfume.
export const addVariant = mutation({
  args: {
    productId: v.id("products"),
    size: v.string(),
    concentration: v.union(
      v.literal("EDP"),
      v.literal("Parfum"),
      v.literal("Extrait"),
      v.literal("EDT")
    ),
    price: v.number(),
    stock: v.number(),
    staffName: v.string(),
  },
  handler: async (ctx, a) => {
    const product = await ctx.db.get(a.productId);
    if (!product) throw new Error("Perfume not found");
    if (a.price < 0 || a.stock < 0) throw new Error("Price and stock cannot be negative");
    const sku = `${product.slug.slice(0, 10).toUpperCase()}-${a.size.replace(/\W/g, "").toUpperCase()}-${a.concentration}`;
    const variantId = await ctx.db.insert("variants", {
      productId: a.productId,
      size: a.size,
      concentration: a.concentration,
      price: a.price,
      sku,
      stock: a.stock,
    });
    await ctx.db.insert("stockLog", {
      variantId,
      productName: product.name,
      label: `${a.size} ${a.concentration}`,
      delta: a.stock,
      kind: "new",
      staffName: a.staffName,
    });
    return variantId;
  },
});

export const recentLog = query({
  handler: async (ctx) => {
    return await ctx.db.query("stockLog").order("desc").take(15);
  },
});
