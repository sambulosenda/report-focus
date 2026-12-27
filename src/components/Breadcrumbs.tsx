import Link from "next/link";
import { cn } from "@/lib/utils";

export type Crumb = { label: string; href?: string };

/** Visible breadcrumb trail matching BreadcrumbList structured data. */
export function Breadcrumbs({ items, className, dark = false }: { items: Crumb[]; className?: string; dark?: boolean }) {
  if (items.length === 0) return null;
  return (
    <nav aria-label="Breadcrumb" className={cn("text-xs font-bold", dark ? "text-on-teal-muted" : "text-muted", className)}>
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((item, i) => {
          const isLast = i === items.length - 1;
          return (
            <li key={`${item.label}-${i}`} className="inline-flex items-center gap-1.5">
              {i > 0 && <span aria-hidden className={dark ? "text-teal-line" : "text-[#9ca3af]"}>/</span>}
              {item.href && !isLast ? (
                <Link href={item.href} className={cn("inline-flex min-h-6 items-center hover:underline", dark ? "text-on-teal" : "text-ink")}>
                  {item.label}
                </Link>
              ) : (
                <span aria-current={isLast ? "page" : undefined} className={cn(isLast && (dark ? "text-white" : "text-ink-2"))}>
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
