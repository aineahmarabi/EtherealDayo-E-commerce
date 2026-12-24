"use client";

import { use, useState } from "react";
import { useQuery } from "convex/react";
import { motion } from "framer-motion";
import Link from "next/link";
import Image from "next/image";
import { api } from "../../../../convex/_generated/api";
import { ProductHeroSkeleton, CollectionGridSkeleton } from "@/components/ui/Skeleton";
import { AddToBag } from "@/components/product/AddToBag";
import { ProductCard } from "@/components/product/ProductCard";
import { BackHome } from "@/components/layout/BackHome";

const ease = [0.16, 1, 0.3, 1] as const;

function ScentMeter({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-sm tracking-widest uppercase text-muted-text font-body">{label}</span>
        <span className="text-sm text-bone/60 font-body">{value}%</span>
      </div>
      <div className="h-1 rounded-full bg-bordeaux-deep/40 overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          whileInView={{ width: `${value}%` }}
          viewport={{ once: true }}
          transition={{ duration: 1, delay: 0.2, ease }}
          className="h-full rounded-full bg-gradient-to-r from-burgundy to-gold"
        />
      </div>
    </div>
  );
}

function ScentPyramid({
  top,
  heart,
  base,
}: {
  top: string[];
  heart: string[];
  base: string[];
}) {
  const tiers = [
    { label: "Top Notes", notes: top, delay: 0 },
    { label: "Heart Notes", notes: heart, delay: 0.1 },
    { label: "Base Notes", notes: base, delay: 0.2 },
  ];

  return (
    <div className="flex flex-col gap-6">
      {tiers.filter((t) => t.notes.length > 0).map(({ label, notes, delay }) => (
        <motion.div
          key={label}
          initial={{ opacity: 0, x: -16 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay, ease }}
          className="flex flex-col gap-2"
        >
          <span className="text-xs tracking-[0.3em] uppercase text-gold font-body">{label}</span>
          <div className="flex flex-wrap gap-2">
            {notes.map((note) => (
              <span
                key={note}
                className="px-4 py-1.5 rounded-full border border-bone/15 text-sm text-bone/80 font-body"
              >
                {note}
              </span>
            ))}
          </div>
        </motion.div>
      ))}
    </div>
  );
}

function BottleDisplay({ image, name }: { image?: string; name: string }) {
  const [imgError, setImgError] = useState(false);

  if (image && !imgError) {
    return (
      <div className="relative w-full h-[58dvh] min-h-[320px] lg:h-[calc(100dvh-14rem)] lg:min-h-[380px] lg:max-h-[760px]">
        {/* Soft glow behind the bottle: depth without a box */}
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-[70%] w-[70%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-burgundy/25 blur-3xl" />
        <Image
          src={image}
          alt={name}
          fill
          className="object-contain drop-shadow-[0_24px_40px_rgba(0,0,0,0.45)]"
          sizes="(max-width: 1024px) 100vw, 50vw"
          onError={() => setImgError(true)}
        />
      </div>
    );
  }
  return (
    <div className="relative w-full h-[58dvh] min-h-[320px] lg:h-[calc(100dvh-14rem)] lg:min-h-[380px] lg:max-h-[760px] flex items-end justify-center">
      {/* Ambient glow */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 rounded-full bg-gold/5 blur-3xl" />
      {/* Bottle SVG placeholder */}
      <motion.div
        animate={{ y: [0, -8, 0] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        className="mb-8"
      >
        <svg viewBox="0 0 100 160" className="w-28 h-44" aria-hidden="true">
          <rect x="36" y="4" width="28" height="22" rx="5" fill="#C9A961" opacity="0.7" />
          <rect x="38" y="26" width="24" height="8" rx="3" fill="#C9A961" opacity="0.4" />
          <rect x="28" y="34" width="44" height="5" rx="2.5" fill="#C9A961" opacity="0.5" />
          <path
            d="M20 39 Q14 54 14 80 L14 138 Q14 152 50 152 Q86 152 86 138 L86 80 Q86 54 80 39 Z"
            fill="#1A1416"
            stroke="#C9A961"
            strokeWidth="1.5"
            strokeOpacity="0.4"
          />
          <rect x="24" y="82" width="52" height="44" rx="3" fill="#C9A961" opacity="0.06" />
          <line x1="24" y1="82" x2="76" y2="82" stroke="#C9A961" strokeWidth="1" strokeOpacity="0.3" />
          <line x1="24" y1="126" x2="76" y2="126" stroke="#C9A961" strokeWidth="1" strokeOpacity="0.3" />
          <path d="M20 50 Q18 90 20 118" stroke="white" strokeWidth="3" strokeOpacity="0.06" fill="none" strokeLinecap="round" />
        </svg>
      </motion.div>
    </div>
  );
}

export default function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const data = useQuery(api.products.getBySlug, { slug });
  const related = useQuery(
    api.products.listActive
  );

  if (data === undefined) {
    return (
      <div className="min-h-dvh bg-ink pt-32 px-4 sm:px-6 lg:px-10">
        <div className="max-w-[1400px] mx-auto">
          <ProductHeroSkeleton />
        </div>
      </div>
    );
  }

  if (data === null) {
    return (
      <div className="min-h-dvh bg-ink pt-40 flex items-center justify-center">
        <div className="text-center">
          <h1 className="font-display text-3xl text-bone">Fragrance not found</h1>
          <Link href="/catalog" className="mt-4 inline-block text-gold hover:text-gold-soft font-body underline underline-offset-4">
            Back to catalog
          </Link>
        </div>
      </div>
    );
  }

  const product = data;
  const variants = (product as { variants?: Array<{ _id: string; size: string; concentration: string; price: number }> }).variants ?? [];
  const mainImage = product.images?.[0];

  // Unconfirmed details are stored as "", "Unknown" or 0 and are not shown
  const details = [product.family, product.perfumer !== "Unknown" && product.perfumer, product.year]
    .filter(Boolean)
    .join(" · ");
  const meters = [
    { label: "Sillage", value: product.sillage },
    { label: "Longevity", value: product.longevity },
    { label: "Intensity", value: product.intensity },
  ].filter((m) => m.value > 0);

  // Related: same family or audience, exclude self
  const relatedProducts = related
    ?.filter(
      (p) =>
        p._id !== product._id &&
        (p.family === product.family || p.audience === product.audience)
    )
    .slice(0, 4);

  return (
    <div className="min-h-dvh bg-ink">
      {/* Back link */}
      <div className="pt-24 pb-0 px-4 sm:px-6 lg:px-10 max-w-[1400px] mx-auto">
        <BackHome
          crumbs={[{ label: "Catalog", href: "/catalog" }, { label: product.name }]}
          className="mt-2"
        />
      </div>

      {/* Product hero */}
      <section className="py-5 lg:py-6 px-4 sm:px-6 lg:px-10">
        <div className="max-w-[1400px] mx-auto">
          <div className="grid lg:grid-cols-2 gap-10 lg:gap-24 items-start">
            {/* Left: bottle + thumbnails */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, ease }}
              className="w-full flex flex-col gap-4 lg:sticky lg:top-24"
            >
              <BottleDisplay image={mainImage} name={product.name} />
              {/* Thumbnail strip */}
              {product.images.length > 1 && (
                <div className="flex gap-3">
                  {product.images.slice(0, 4).map((img: string, i: number) => (
                    <div key={i} className="w-16 h-16 rounded-xl overflow-hidden border border-bone/10 bg-bone/[0.04] flex-shrink-0 cursor-pointer hover:border-gold/60 transition-colors">
                      <Image src={img} alt={`${product.name} view ${i + 1}`} width={64} height={64} className="w-full h-full object-contain" />
                    </div>
                  ))}
                </div>
              )}
            </motion.div>

            {/* Right: info */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, ease }}
              className="flex flex-col gap-8 pt-2 lg:pt-6"
            >
              {/* Brand + name */}
              <div className="flex flex-col gap-2">
                <span className="eyebrow">
                  {product.brandName}
                </span>
                <h1 className="font-display text-5xl md:text-7xl font-light text-bone tracking-tighter leading-[0.95]">
                  {product.name}
                </h1>
                <p className="text-sm text-muted-text font-body uppercase tracking-[0.18em]">
                  {details}
                </p>
              </div>

              {/* Divider */}
              <div className="hairline" />

              {/* Add to bag */}
              <AddToBag
                productId={product._id}
                productName={product.name}
                brandName={product.brandName}
                variants={variants.map((v) => ({ ...v, id: v._id }))}
                image={mainImage}
              />

              {/* Divider */}
              <div className="hairline" />

              {/* The Story / Description */}
              <div className="flex flex-col gap-2">
                <span className="eyebrow">The Story</span>
                <p className="text-lg text-bone/70 font-body leading-relaxed whitespace-pre-line">
                  {product.story}
                </p>
              </div>

              {/* Divider */}
              <div className="hairline" />

              {/* Scent Profile & Performance Side by Side */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 items-start">
                {/* Scent Profile notes */}
                <div className="flex flex-col gap-3">
                  <span className="eyebrow">Scent Profile</span>
                  <ScentPyramid
                    top={product.notesTop}
                    heart={product.notesHeart}
                    base={product.notesBase}
                  />
                </div>

                {/* Scent meters */}
                {meters.length > 0 && (
                  <div className="flex flex-col gap-3">
                    <span className="eyebrow">Performance</span>
                    <div className="flex flex-col gap-3">
                      {meters.map((m) => (
                        <ScentMeter key={m.label} label={m.label} value={m.value} />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Related */}
      {(related === undefined || (relatedProducts && relatedProducts.length > 0)) && (
        <section className="py-20 lg:py-28 px-4 sm:px-6 lg:px-10 border-t border-bone/10">
          <div className="max-w-[1400px] mx-auto">
            <h2 className="font-display text-4xl md:text-5xl font-light text-bone mb-12 tracking-tight">You May Also Like</h2>
            {relatedProducts === undefined ? (
              <CollectionGridSkeleton count={4} />
            ) : (
              <motion.div
                initial="hidden"
                whileInView="show"
                viewport={{ once: true }}
                variants={{ hidden: {}, show: { transition: { staggerChildren: 0.08 } } }}
                className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-10 lg:gap-x-8"
              >
                {relatedProducts.map((p) => (
                  <ProductCard key={p._id} product={p} />
                ))}
              </motion.div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
