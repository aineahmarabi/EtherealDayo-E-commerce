"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import Image from "next/image";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { CollectionGridSkeleton, BrandCardSkeleton } from "@/components/ui/Skeleton";
import { ProductCard } from "@/components/product/ProductCard";
import { ArrowRight } from "lucide-react";
import { getBrandImage } from "@/lib/brandImages";

const ease = [0.16, 1, 0.3, 1] as const;

function SectionReveal({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.6, ease }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function SectionHeader({ label, title, href }: { label: string; title: string; href: string }) {
  return (
    <div className="flex items-end justify-between gap-6 mb-12 lg:mb-16">
      <div className="flex flex-col gap-4">
        <span className="flex items-center gap-4">
          <span className="h-px w-8 bg-gold" />
          <span className="eyebrow">{label}</span>
        </span>
        <h2 className="font-display text-4xl md:text-6xl font-light text-bone tracking-tight leading-none">{title}</h2>
      </div>
      <Link
        href={href}
        className="flex items-center gap-2 pb-1 text-sm uppercase tracking-[0.18em] text-bone/70 hover:text-gold transition-colors font-body group shrink-0"
      >
        <span className="border-b border-bone/25 group-hover:border-gold pb-1 transition-colors">View all</span>
        <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
      </Link>
    </div>
  );
}

function BrandsRow() {
  const brands = useQuery(api.brands.list);

  return (
    <section className="py-20 lg:py-28 px-4 sm:px-6 lg:px-10 border-t border-bone/10">
      <div className="max-w-[1600px] mx-auto">
        <SectionReveal>
          <SectionHeader
            label="The Houses"
            title="Shop by Brand"
            href="/brands"
          />
        </SectionReveal>

        {brands === undefined || brands.length === 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 lg:gap-6">
            {Array.from({ length: 5 }).map((_, i) => <BrandCardSkeleton key={i} />)}
          </div>
        ) : (
          <motion.div
            initial="hidden"
            whileInView="show"
            viewport={{ once: true }}
            variants={{ hidden: {}, show: { transition: { staggerChildren: 0.07 } } }}
            className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 lg:gap-6"
          >
            {brands.map((brand) => (
              <motion.div
                key={brand._id}
                variants={{
                  hidden: { opacity: 0, y: 16 },
                  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease } },
                }}
              >
                <Link
                  href={`/brand/${brand.slug}`}
                  className="group flex h-full flex-col items-center gap-4 p-6 sm:p-8 rounded-2xl border border-bone/10 hover:border-gold/40 hover:bg-bone/[0.03] transition-all duration-500"
                >
                  {/* Brand logo / monogram */}
                  {(() => {
                    const img = getBrandImage(brand.slug);
                    return img ? (
                      <div className="w-16 h-16 rounded-full overflow-hidden border border-gold/20 group-hover:border-gold/50 transition-colors flex items-center justify-center bg-white">
                        <Image
                          src={img}
                          alt={brand.name}
                          width={48}
                          height={48}
                          className="object-contain w-10 h-10"
                        />
                      </div>
                    ) : (
                      <div className="w-12 h-12 rounded-full border border-gold/30 flex items-center justify-center group-hover:border-gold/60 transition-colors">
                        <span className="font-display text-2xl text-gold">{brand.name.charAt(0)}</span>
                      </div>
                    );
                  })()}
                  <span className="text-xl font-display text-bone text-center leading-tight group-hover:text-gold transition-colors">{brand.name}</span>
                  <p className="text-sm text-muted-text font-body text-center line-clamp-2">{brand.description}</p>
                </Link>
              </motion.div>
            ))}
          </motion.div>
        )}
      </div>
    </section>
  );
}

function AllFragrancesRow() {
  const products = useQuery(api.products.listActive);

  return (
    <section className="py-20 lg:py-28 px-4 sm:px-6 lg:px-10 border-t border-bone/10">
      <div className="max-w-[1600px] mx-auto">
        <SectionReveal>
          <SectionHeader
            label="The Collection"
            title="All Fragrances"
            href="/catalog"
          />
        </SectionReveal>
        {products === undefined || products.length === 0 ? (
          <CollectionGridSkeleton count={8} />
        ) : (
          <motion.div
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: "-40px" }}
            variants={{ hidden: {}, show: { transition: { staggerChildren: 0.04 } } }}
            className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-10 lg:gap-x-8 lg:gap-y-14"
          >
            {products.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </motion.div>
        )}
      </div>
    </section>
  );
}

function EditorialBand() {
  return (
    <section className="py-28 lg:py-40 px-4 sm:px-6 lg:px-10 border-t border-bone/10">
      <div className="max-w-4xl mx-auto text-center">
        <SectionReveal>
          <div className="hairline mb-14 max-w-xs mx-auto" />
          <blockquote className="font-display text-4xl md:text-6xl font-light text-bone/90 leading-[1.1] tracking-tight">
            &ldquo;Perfume is the most intense form of{" "}
            <em className="italic text-gold">memory.&rdquo;</em>
          </blockquote>
          <div className="hairline mt-14 max-w-xs mx-auto" />
        </SectionReveal>
      </div>
    </section>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="py-20 text-center">
      <p className="text-muted-text font-body text-sm">{message}</p>
    </div>
  );
}

export function HomeSections() {
  return (
    <div className="bg-ink">
      <BrandsRow />
      <AllFragrancesRow />
      <EditorialBand />
    </div>
  );
}
