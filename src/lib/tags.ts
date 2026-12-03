/** Topic tags are stored as typed by the newsroom ("cyril ramaphosa", "SAPS"); these turn them into addresses and names. */

/** A topic with fewer stories than this stays out of the sitemap and out of search results. */
export const TAG_INDEX_MIN = 5;

/** Short names that are always written in capitals. */
const ACRONYMS = new Set([
  "agoa", "anc", "au", "brics", "ccc", "cosatu", "da", "dirco", "drc", "eff", "ecowas", "fifa", "icc", "icj", "idac", "iec", "imf", "mdc", "mk", "nato", "npa",
  "saps", "sadc", "sabc", "sars", "uk", "un", "unhcr", "us", "usa", "who", "zanu-pf", "zbc", "zec", "zimsec", "zrp", "zimra",
]);

/** Multi-word phrases whose official spelling includes punctuation or capitals. */
const PHRASES: Record<string, string> = {
  "zanu pf": "ZANU-PF",
  "zanu-pf": "ZANU-PF",
};

/** A tag's address part: lowercase, words joined by hyphens, e.g. "cyril-ramaphosa". */
export function tagSlug(tag: string) {
  return tag.trim().toLowerCase().replace(/\s+/g, "-");
}

/** Link to a tag's page. */
export function tagHref(tag: string) {
  return `/tag/${encodeURIComponent(tagSlug(tag))}`;
}

/** A tag as a heading: "cyril ramaphosa" is "Cyril Ramaphosa", "saps" is "SAPS", "zanu pf" is "ZANU-PF". */
export function tagName(tag: string) {
  const normalized = tag.trim().replace(/\s+/g, " ");
  const exact = PHRASES[normalized.toLowerCase()];
  if (exact) return exact;
  return normalized
    .split(" ")
    .map((w) =>
      ACRONYMS.has(w.toLowerCase())
        ? w.toUpperCase()
        : w === w.toLowerCase()
          ? w.split("-").map((part) => (ACRONYMS.has(part) ? part.toUpperCase() : part.charAt(0).toUpperCase() + part.slice(1))).join("-")
          : w,
    )
    .join(" ");
}
