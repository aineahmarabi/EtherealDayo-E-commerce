import Link from "next/link";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

type Crumb = { label: string; href?: string };

/**
 * Breadcrumb for inner pages: a clear "Home" pill (always one tap back to the
 * homepage) followed by where the visitor is. Intermediate crumbs can link.
 */
export function BackHome({
  crumbs = [],
  className,
}: {
  crumbs?: Crumb[];
  className?: string;
}) {
  return (
    <nav aria-label="Breadcrumb" className={cn("flex w-fit max-w-full flex-wrap items-center gap-x-3 gap-y-2", className)}>
      <Link
        href="/"
        className="group inline-flex items-center gap-2 rounded-full border border-bone/15 bg-noir/40 px-4 py-2 text-xs font-medium uppercase tracking-[0.2em] text-bone/80 backdrop-blur-md transition-colors hover:border-gold hover:text-gold"
      >
        <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-x-1" />
        Home
      </Link>
      {crumbs.map((c, i) => {
        const last = i === crumbs.length - 1;
        return (
          <span key={`${c.label}-${i}`} className="flex min-w-0 items-center gap-3">
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-bone/30" />
            {c.href && !last ? (
              <Link href={c.href} className="truncate text-xs uppercase tracking-[0.2em] text-bone/60 transition-colors hover:text-gold">
                {c.label}
              </Link>
            ) : (
              <span aria-current={last ? "page" : undefined} className="truncate text-xs uppercase tracking-[0.2em] text-gold">
                {c.label}
              </span>
            )}
          </span>
        );
      })}
    </nav>
  );
}
