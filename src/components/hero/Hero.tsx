"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useQuery } from "convex/react";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { api } from "../../../convex/_generated/api";

const ease = [0.16, 1, 0.3, 1] as const;

type Product = {
  _id: string;
  name: string;
  slug?: string;
  brandName: string;
  images: string[];
};

/* Per-column loop durations (literal classes so Tailwind can see them). */
const DURATIONS = [
  "[--marquee-dur:140s]",
  "[--marquee-dur:175s]",
  "[--marquee-dur:155s]",
] as const;

/* Two columns on phones, three from tablet up. */
function useColumnCount() {
  const [cols, setCols] = useState(3);
  useEffect(() => {
    const calc = () => setCols(window.innerWidth < 640 ? 2 : 3);
    calc();
    window.addEventListener("resize", calc, { passive: true });
    return () => window.removeEventListener("resize", calc);
  }, []);
  return cols;
}

function Tile({ product }: { product: Product }) {
  return (
    <Link
      href={`/product/${product.slug ?? product._id}`}
      className="group relative block aspect-[4/5] w-full overflow-hidden rounded-2xl bg-gradient-to-b from-bone/[0.07] to-bone/[0.02] ring-1 ring-inset ring-bone/10 transition-all duration-500 hover:ring-gold/50"
      aria-label={`${product.name} by ${product.brandName}`}
    >
      <Image
        src={product.images[0]}
        alt={product.name}
        fill
        sizes="(max-width: 640px) 40vw, (max-width: 1024px) 28vw, 18vw"
        className="object-contain p-5 transition-transform duration-700 group-hover:scale-105"
      />
      <div className="absolute inset-x-0 bottom-0 translate-y-2 bg-gradient-to-t from-noir/95 to-transparent p-4 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
        <p className="truncate text-xs uppercase tracking-[0.22em] text-gold">{product.brandName}</p>
        <p className="truncate font-display text-lg text-bone">{product.name}</p>
      </div>
    </Link>
  );
}

function GalleryColumn({ items, index }: { items: Product[]; index: number }) {
  /* Repeat until one "half" is tall enough, then double it for a seamless loop. */
  const half = useMemo(() => {
    if (items.length === 0) return [];
    const out: Product[] = [];
    /* Every perfume appears once per loop; only pad when a column is very short. */
    while (out.length < 4) out.push(...items);
    if (out.length === 0) out.push(...items);
    return out;
  }, [items]);

  /* Waterfall: every column flows downward at its own pace. */
  const down = true;

  return (
    <motion.div
      initial={{ opacity: 0, y: 32 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.9, ease, delay: 0.2 + index * 0.1 }}
      className={`flex-1 overflow-hidden ${index === 1 ? "lg:mt-16" : ""}`}
    >
      <div
        className={`flex flex-col gap-4 will-change-transform ${
          down ? "marquee-down" : "marquee-up"
        } ${DURATIONS[index % DURATIONS.length]}`}
      >
        {[...half, ...half].map((p, i) => (
          <Tile key={`${p._id}-${i}`} product={p} />
        ))}
      </div>
    </motion.div>
  );
}

export function Hero() {
  const products = useQuery(api.products.listActive) as Product[] | undefined;
  const cols = useColumnCount();

  const withImages = useMemo(
    () => (products ?? []).filter((p) => p.images && p.images.length > 0),
    [products]
  );
  const columns = useMemo(() => {
    const buckets: Product[][] = Array.from({ length: cols }, () => []);
    withImages.forEach((p, i) => buckets[i % cols].push(p));
    return buckets;
  }, [withImages, cols]);

  const brandCount = useMemo(
    () => new Set((products ?? []).map((p) => p.brandName)).size,
    [products]
  );

  return (
    <section
      className="relative isolate min-h-dvh w-full overflow-hidden bg-noir"
      aria-label="Ethereal Dayo — Maison de Parfum"
    >
      {/* Soft light behind the copy */}
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_20%_45%,rgba(89,40,166,0.28),transparent_55%)]" />

      <div className="mx-auto grid min-h-dvh max-w-[1600px] items-center gap-8 px-4 pt-24 pb-16 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-10">
        {/* ── Copy ─────────────────────────────────────────────── */}
        <div className="relative z-10 flex flex-col lg:col-span-6">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease }}
            className="mb-8 flex items-center gap-4"
          >
            <span className="h-px w-10 bg-gold" />
            <span className="eyebrow">Maison de Parfum</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease, delay: 0.1 }}
            className="font-display text-7xl font-light leading-[0.9] tracking-tighter text-bone sm:text-8xl lg:text-9xl"
          >
            Ethereal
            <span className="block italic text-gold">Dayo</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease, delay: 0.2 }}
            className="mt-8 max-w-md text-base leading-relaxed text-bone/70 sm:text-lg"
          >
            {withImages.length > 0
              ? `${products?.length ?? withImages.length} signature fragrances from ${brandCount} coveted houses, ready to explore.`
              : "Signature fragrances from the world's most coveted houses."}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease, delay: 0.3 }}
            className="mt-10 flex flex-wrap items-center gap-4"
          >
            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} transition={{ duration: 0.2 }}>
              <Link
                href="/catalog"
                className="inline-flex items-center gap-3 rounded-xl bg-gold px-8 py-4 text-sm font-medium uppercase tracking-[0.2em] text-noir transition-opacity hover:opacity-90"
              >
                Shop the Collection
                <ArrowRight className="h-4 w-4" />
              </Link>
            </motion.div>
            <Link
              href="/brands"
              className="group inline-flex items-center gap-2 px-2 py-4 text-sm font-medium uppercase tracking-[0.2em] text-bone/80 transition-colors hover:text-gold"
            >
              <span className="border-b border-bone/30 pb-1 transition-colors group-hover:border-gold">Shop by Brand</span>
            </Link>
          </motion.div>
        </div>

        {/* ── Slow gallery of bottles ──────────────────────────── */}
        <div className="marquee-pause fade-y relative h-[56dvh] lg:col-span-6 lg:h-[88dvh]">
          <div className="flex h-full gap-4">
            {columns.map((items, i) => (
              <GalleryColumn key={`${cols}-${i}`} items={items} index={i} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
