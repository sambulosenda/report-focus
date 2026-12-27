import { cn } from "@/lib/utils";
import { SITE_NAME } from "@/lib/site";

/** The RF tile from the app icon: white initials on teal over the red bar. Sized in em, so it follows the text beside it. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("relative inline-flex h-[1.2em] w-[1.2em] flex-none items-center justify-center bg-teal", className)}>
      <span className="font-headline -mt-[0.14em] text-[0.68em] font-semibold leading-none tracking-[-0.04em] text-white">RF</span>
      <span className="absolute bottom-[0.15em] left-1/2 h-[0.07em] w-[0.6em] -translate-x-1/2 bg-brand" />
    </span>
  );
}

/** The masthead: "Report Focus News" set in Playfair Display SemiBold, with the RF tile in front where `mark` is set. */
export function Logo({ dark = false, mark = false, className }: { dark?: boolean; mark?: boolean; className?: string }) {
  const name = <span className={cn("masthead", dark ? "text-white" : "text-ink", !mark && className)}>{SITE_NAME}</span>;
  if (!mark) return name;
  return (
    <span className={cn("inline-flex items-center gap-[0.32em]", className)}>
      <LogoMark />
      {name}
    </span>
  );
}
