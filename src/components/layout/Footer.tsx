"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { NewsletterForm } from "./NewsletterForm";

const NAV_LINKS = [
  { label: "For Her", href: "/for-her" },
  { label: "For Him", href: "/for-him" },
  { label: "Catalog", href: "/catalog" },
  { label: "Shop by Brand", href: "/brands" },
  { label: "Bestsellers", href: "/bestsellers" },
  { label: "New Arrivals", href: "/new-arrivals" },
];

const SUPPORT_LINKS = [
  { label: "Contact & Inquiry", href: "/contact" },
  { label: "Track Order", href: "/track" },
  { label: "Shipping", href: "/shipping" },
  { label: "Returns", href: "/returns" },
];

const LEGAL_LINKS = [
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Terms of Service", href: "/terms" },
];

export function Footer() {
  const pathname = usePathname();

  if (pathname.startsWith("/admin") || pathname.startsWith("/checkout")) {
    return null;
  }

  return (
    <footer className="bg-noir border-t border-bone/10">
      {/* Top hairline */}
      <div className="hairline" />

      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 pt-24 pb-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 lg:gap-16">

          {/* Brand column */}
          <div className="md:col-span-1 flex flex-col gap-6">
            <div className="flex flex-col gap-2">
              <Link href="/" aria-label="Ethereal Dayo — Home" className="relative overflow-hidden h-[50px] w-[220px] mb-2">
                <Image src="/logo.png" alt="Ethereal Dayo" width={300} height={300} className="object-contain w-[300px] h-[300px] absolute top-1/2 left-[-15px] -translate-y-1/2" />
              </Link>
              <span className="eyebrow">
                Maison de Parfum
              </span>
            </div>
            <p className="font-display text-xl font-light text-bone/80 leading-snug max-w-xs">
              Ultra-luxury niche fragrances, curated from the world&apos;s most
              singular perfumers. Every bottle, an argument for slowness.
            </p>
          </div>

          {/* Collections */}
          <div className="flex flex-col gap-5">
            <p className="eyebrow">
              Collections
            </p>
            <nav className="flex flex-col gap-3">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="text-base text-bone/60 hover:text-gold transition-colors duration-200 font-body"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>

          {/* Support */}
          <div className="flex flex-col gap-5">
            <p className="eyebrow">
              Support
            </p>
            <nav className="flex flex-col gap-3">
              {[...SUPPORT_LINKS, ...LEGAL_LINKS].map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="text-base text-bone/60 hover:text-gold transition-colors duration-200 font-body"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>

          {/* Newsletter */}
          <div className="flex flex-col gap-5">
            <p className="eyebrow">
              Stay Rare
            </p>
            <p className="text-base text-muted-text font-body leading-relaxed">
              New arrivals, rare drops, and olfactory dispatches — for those who choose carefully.
            </p>
            <NewsletterForm />
          </div>
        </div>
        
        <div className="mt-16 pt-8 border-t border-bone/10 flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
          <p className="text-sm text-muted-text font-body text-center">
            © {new Date().getFullYear()} Ethereal Dayo. All rights reserved.
          </p>
          <span aria-hidden="true" className="hidden h-4 w-px bg-bone/25 sm:block">
          </span>
          <a
            href="https://marabimadeit.co.ke"
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-1 text-sm text-bone/80 font-body transition-colors hover:text-gold"
          >
            <span className="underline underline-offset-4 decoration-bone/40 transition-colors group-hover:decoration-gold">
              Marabi Made It
            </span>
            <ArrowUpRight
              aria-hidden="true"
              className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            />
          </a>
        </div>
      </div>
    </footer>
  );
}

