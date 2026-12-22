"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { Search, X, TrendingUp } from "lucide-react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useSearchStore } from "@/store/cartStore";
import { cn, debounce } from "@/lib/utils";

const POPULAR = ["oud", "rose", "leather", "amber", "incense", "vetiver"];

/**
 * Search that lives inside the navbar: the glass pill morphs into an input,
 * and results drop down from it. No separate search bar or full-screen overlay.
 */
export function NavSearch() {
  const { closeSearch } = useSearchStore();
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const results = useQuery(
    api.products.search,
    debouncedQuery.length >= 2 ? { query: debouncedQuery } : "skip"
  );
  const logMiss = useMutation(api.search.logMiss);

  const debouncedSet = useRef(
    debounce((...args: unknown[]) => setDebouncedQuery(args[0] as string), 150)
  ).current;

  // Focus as soon as the bar morphs open
  useEffect(() => {
    const t = setTimeout(() => inputRef.current?.focus(), 120);
    return () => clearTimeout(t);
  }, []);

  // Log search misses (once per term)
  const loggedMissFor = useRef("");
  useEffect(() => {
    if (debouncedQuery.length >= 2 && results !== undefined && results.length === 0) {
      if (loggedMissFor.current !== debouncedQuery) {
        logMiss({ term: debouncedQuery });
        loggedMissFor.current = debouncedQuery;
      }
    }
  }, [debouncedQuery, results, logMiss]);

  // Escape closes; so does tapping anywhere outside the search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeSearch();
    };
    const onPointer = (e: PointerEvent) => {
      const el = rootRef.current;
      if (!el || el.offsetParent === null) return; // the other (hidden) breakpoint copy
      if (!el.contains(e.target as Node)) closeSearch();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointer);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointer);
    };
  }, [closeSearch]);

  const handleInput = (v: string) => {
    setQuery(v);
    debouncedSet(v);
  };

  const showResults = debouncedQuery.length >= 2;

  return (
    <motion.div
      ref={rootRef}
      initial={{ opacity: 0, width: 40 }}
      animate={{ opacity: 1, width: "var(--nav-search-w, 11rem)" }}
      exit={{ opacity: 0, width: 40 }}
      transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}
      role="search"
      aria-label="Search fragrances"
      className="flex min-w-0 items-center [--nav-search-w:100%] lg:[--nav-search-w:11rem]"
    >
      {/* Compact field, sitting in the bar beside the other icons */}
      <div className="flex h-10 w-full min-w-0 items-center gap-2 rounded-full border border-bone/20 bg-noir/30 pl-3 pr-1.5 transition-colors focus-within:border-gold">
        <Search size={16} className="pointer-events-none shrink-0 text-gold" />
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => handleInput(e.target.value)}
          placeholder="Search…"
          className="min-w-0 flex-1 bg-transparent text-sm text-bone placeholder:text-bone/50 font-body outline-none focus:outline-none focus-visible:!outline-none"
          aria-label="Search"
          autoComplete="off"
          spellCheck={false}
        />
        <button
          onClick={closeSearch}
          aria-label="Close search"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-bone/70 transition-colors hover:bg-bone/10 hover:text-bone cursor-pointer"
        >
          <X size={14} />
        </button>
      </div>

      {/* Results drop out of the bar */}
      <AnimatePresence mode="wait">
        <motion.div
          key={showResults ? "results" : "idle"}
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2 }}
          className="liquid-glass-menu absolute inset-x-0 top-full mt-3 max-h-[60vh] overflow-y-auto rounded-3xl lg:left-auto lg:right-0 lg:w-[26rem]"
        >
          {showResults ? (
            results === undefined ? (
              <div className="p-8 text-center text-sm text-muted-text font-body">Searching…</div>
            ) : results.length === 0 ? (
              <div className="p-8 text-center">
                <p className="font-display text-xl text-bone/80">
                  No results for &ldquo;{debouncedQuery}&rdquo;
                </p>
                <p className="mt-2 text-sm text-muted-text font-body">Try a note, house, or olfactory family.</p>
                <Link
                  href="/catalog"
                  onClick={closeSearch}
                  className="mt-4 inline-block text-sm text-gold underline underline-offset-4 transition-colors hover:text-gold-soft font-body"
                >
                  Browse all fragrances →
                </Link>
              </div>
            ) : (
              <div className="py-2">
                <p className="px-5 py-2 text-xs uppercase tracking-[0.2em] text-gold font-body">Fragrances</p>
                {results.map((product) => {
                  const image = (product as { images?: string[] }).images?.[0];
                  return (
                    <Link
                      key={product._id}
                      href={`/product/${(product as { slug?: string }).slug ?? product._id}`}
                      onClick={closeSearch}
                      className="flex items-center gap-4 px-5 py-3 transition-colors hover:bg-bone/10"
                    >
                      <div className="relative flex h-14 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-bone/10">
                        {image ? (
                          <Image src={image} alt={product.name} fill className="object-contain p-1" sizes="48px" />
                        ) : (
                          <SearchBottleIcon />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-display text-xl text-white">{product.name}</p>
                        <p className="truncate text-sm text-bone/75 font-body">
                          {product.brandName} · {product.family}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )
          ) : (
            <div className="p-6">
              <div className="mb-4 flex items-center gap-2">
                <TrendingUp size={14} className="text-gold" />
                <p className="text-xs uppercase tracking-[0.2em] text-muted-text font-body">Popular searches</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {POPULAR.map((term) => (
                  <button
                    key={term}
                    onClick={() => {
                      handleInput(term);
                      inputRef.current?.focus();
                    }}
                    className={cn(
                      "rounded-full border border-bone/15 px-4 py-2 text-sm text-bone/80 font-body cursor-pointer",
                      "transition-colors hover:border-gold hover:text-gold"
                    )}
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
}

function SearchBottleIcon() {
  return (
    <svg viewBox="0 0 20 26" className="h-6 w-5" aria-hidden="true">
      <rect x="7" y="1" width="6" height="4" rx="1" fill="#C9A961" opacity="0.5" />
      <path
        d="M4 5 Q3 10 3 15 L3 23 Q3 25 10 25 Q17 25 17 23 L17 15 Q17 10 16 5 Z"
        fill="#2A0A12"
        stroke="#C9A961"
        strokeWidth="0.5"
        strokeOpacity="0.4"
      />
    </svg>
  );
}
