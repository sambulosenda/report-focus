import type { Metadata } from "next";
import { authorBlurb, CONTACT, NOT_FOUND_DESCRIPTION, OG_LOCALE, sectionBlurb, SITE_NAME, SOCIAL, topicBlurb, TWITTER_HANDLE } from "@/lib/site";
import { SOCIAL_HEIGHT, SOCIAL_WIDTH, socialImagePath } from "@/lib/social-image";
import { siteUrl } from "@/lib/utils";

/** Branded card used when a page or story has no picture of its own. */
export const SHARE_IMAGE = { url: "/share-image.png", width: 1200, height: 630, alt: SITE_NAME };

/** Square newsroom logo meeting Google's >=112×112 Organization.logo requirement. */
export const PUBLISHER_LOGO = { url: "/web-app-manifest-512x512.png", width: 512, height: 512 };

/** A site path or full URL as a full URL. */
export function absoluteUrl(pathOrUrl: string) {
  return pathOrUrl.startsWith("/") ? siteUrl(pathOrUrl) : pathOrUrl;
}

/** One name for the newsroom in structured data, so every story's publisher points at the same organisation. */
export const orgId = () => siteUrl("/#organization");

/** The newsroom as Google knows it, for the publisher field of structured data. */
export function publisherLd() {
  return {
    "@type": "NewsMediaOrganization",
    "@id": orgId(),
    name: SITE_NAME,
    url: siteUrl("/"),
    logo: { "@type": "ImageObject", url: siteUrl(PUBLISHER_LOGO.url), width: PUBLISHER_LOGO.width, height: PUBLISHER_LOGO.height },
  };
}

/** The site node referenced by isPartOf across all pages. */
export function websiteLd() {
  return {
    "@type": "WebSite",
    "@id": siteUrl("/#website"),
    name: SITE_NAME,
    alternateName: "Report Focus",
    url: siteUrl("/"),
    inLanguage: "en",
    publisher: { "@id": orgId() },
  };
}

/**
 * The full description of the newsroom for the homepage and About/Contact pages: its policies,
 * contacts and social accounts. Search engines and AI answer engines read these to judge who stands behind the reporting.
 */
export function organizationLd() {
  const contact = (contactType: string, email: string) => ({ "@type": "ContactPoint", contactType, email });
  return {
    ...publisherLd(),
    alternateName: "Report Focus",
    description: `Independent newsroom founded in ${CONTACT.city} in ${CONTACT.founded}, covering Zimbabwe, South Africa and the rest of Africa.`,
    foundingDate: CONTACT.founded,
    foundingLocation: { "@type": "Country", name: "United Kingdom" },
    address: { "@type": "PostalAddress", addressCountry: CONTACT.countryCode },
    areaServed: [
      { "@type": "Country", name: "Zimbabwe" },
      { "@type": "Country", name: "South Africa" },
      { "@type": "Continent", name: "Africa" },
    ],
    email: CONTACT.editor,
    publishingPrinciples: siteUrl("/standards"),
    ethicsPolicy: siteUrl("/standards"),
    verificationFactCheckingPolicy: siteUrl("/standards"),
    correctionsPolicy: siteUrl("/corrections"),
    masthead: siteUrl("/about"),
    ownershipFundingInfo: siteUrl("/about"),
    actionableFeedbackPolicy: siteUrl("/contact"),
    contactPoint: [
      contact("newsroom", CONTACT.editor),
      contact("news tips", CONTACT.tips),
      contact("corrections", CONTACT.corrections),
      contact("advertising", CONTACT.advertising),
    ],
    sameAs: SOCIAL.map((s) => s.url),
  };
}

/** Bylines that name a desk rather than a person. In structured data they are the newsroom itself. */
const DESK_BYLINES = new Set(["news reporter", "staff reporter", "staff writer", "news desk", "report focus news", "report focus"]);

/** News agencies whose copy runs under their own byline, with their home pages. */
const WIRES: Record<string, { name: string; url: string }> = {
  reuters: { name: "Reuters", url: "https://www.reuters.com" },
  ap: { name: "The Associated Press", url: "https://apnews.com" },
  "associated press": { name: "The Associated Press", url: "https://apnews.com" },
  afp: { name: "AFP", url: "https://www.afp.com" },
  // An old WordPress account spelled AFP this way.
  apf: { name: "AFP", url: "https://www.afp.com" },
};

/** True when a byline is a desk or a news agency rather than a named person. */
export function isDeskByline(name: string) {
  const key = name.trim().toLowerCase();
  return DESK_BYLINES.has(key) || key in WIRES;
}

/** The byline readers see. "News Reporter" is an old account name; the editorial standards page explains "Staff Reporter". */
export function bylineName(name: string) {
  return name.trim().toLowerCase() === "news reporter" ? "Staff Reporter" : name;
}

/**
 * True for a news agency byline. Agency stories run word for word without a syndication licence, so they are kept
 * out of search results and sitemaps: the agency's own copy is the original, and ours would only compete with it.
 */
export function isWireByline(name: string) {
  return name.trim().toLowerCase() in WIRES;
}

/**
 * Sign-ups whose names are still raw usernames. Their profile pages stay out of search, and they get no Person
 * record, until the owner confirms they are real reporters. The stories themselves stay published.
 */
const UNCONFIRMED_AUTHORS = new Set(["samvanatta799", "rosariavalenzuel", "rethakroeger"]);

export function isUnconfirmedAuthor(slug: string) {
  return UNCONFIRMED_AUTHORS.has(slug);
}

/** True when an author has a public, indexable journalist profile page. */
export function hasPublicAuthorProfile(author: { name: string; slug: string }) {
  return !isDeskByline(author.name) && !isUnconfirmedAuthor(author.slug);
}

/**
 * A story's author for structured data. A person stays a Person; a desk byline such as "Staff Reporter"
 * or an unconfirmed username account becomes the newsroom, and a wire byline the agency, so search engines
 * don't take them for verified individual reporters.
 */
export function authorLd(author: { name: string; slug: string; title?: string | null }) {
  const key = author.name.trim().toLowerCase();
  if (DESK_BYLINES.has(key) || isUnconfirmedAuthor(author.slug)) {
    return { "@type": "Organization", "@id": orgId(), name: SITE_NAME, url: siteUrl("/") };
  }
  const wire = WIRES[key];
  if (wire) return { "@type": "Organization", name: wire.name, url: wire.url };
  const url = siteUrl(`/author/${author.slug}`);
  return { "@type": "Person", "@id": `${url}#person`, name: author.name, url, ...(author.title ? { jobTitle: author.title } : {}) };
}

/** A wire dateline at the start of a story, such as "KIGALI, Rwanda – " or "HARARE- ". */
const DATELINE = /^[A-Z]{2,}(?:\s+[A-Z]{2,})*(?:,\s*[A-Za-z][A-Za-z .'-]{0,60})?\s*[–—-]\s+/;
/** "By Brilliant Pongo Report Focus News | " left over from an old byline line. */
const BYLINE_MASTHEAD = /^By\s+.+?\bReport Focus News\s*\|\s*/i;
/** "By Brilliant Pongo " when the byline and the first sentence share a line. */
const BYLINE_PREFIX = /^By\s+(?:[A-Z][\p{L}.'’-]+)(?:\s+[A-Z][\p{L}.'’-]+){0,3}\s+/u;

/** Drops a leading dateline, byline and a trailing ellipsis so the description starts on the news. */
export function cleanLead(text: string) {
  let t = text.replace(/\s+/g, " ").trim().replace(/(?:\.{3}|…)+$/u, "").trim();
  let prev = "";
  while (t && t !== prev) {
    prev = t;
    t = t.replace(DATELINE, "").replace(BYLINE_MASTHEAD, "").replace(BYLINE_PREFIX, "").trim();
  }
  return t.replace(/\s+By\s+[^|.]{2,60}?Report Focus News\b[\s\S]*$/i, "").trim();
}

const ABBREV = /\b(?:No|Nos|Mr|Mrs|Ms|Dr|Prof|St|Gen|Lt|Col|Maj|Capt|Sgt|Rev|Hon|Adv|Jr|Sr|Inc|Ltd|Co|vs|etc|U\.S|U\.K|S\.A|e\.g|i\.e)\.$/i;
const TRAILING_STOP = /\s+(?:a|an|the|and|or|but|of|to|in|on|at|for|with|by|from|over|through|that|as|is|are|was|were)$/i;

/** Keep a complete sentence when possible; never invent punctuation for a clipped phrase. */
export function metaDescription(text: string, max = 155) {
  const t = cleanLead(text);
  if (t.length <= max) return t;
  let cut = -1;
  for (const m of t.slice(0, max + 1).matchAll(/[.!?](?=\s|$)/g)) {
    const end = m.index! + 1;
    if (end <= max && !ABBREV.test(t.slice(0, end))) cut = end;
  }
  if (cut >= 70) return t.slice(0, cut);
  let out = t.slice(0, max);
  if (t[max] !== " " && out.lastIndexOf(" ") > 0) out = out.slice(0, out.lastIndexOf(" "));
  out = out.replace(/[\s,;:–—-]+$/, "");
  while (TRAILING_STOP.test(out)) out = out.replace(TRAILING_STOP, "");
  return out.replace(/[\s,;:–—-]+$/, "").trim();
}

/** The sentence search engines should quote: the standfirst, or the first real paragraph of the story. */
export function storyDescription(summary: string, body: string, clip = true) {
  const pieces = [summary, ...body.split(/\n+/)];
  for (const raw of pieces) {
    const line = raw
      .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
      .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/^[#>*\s]+/, "")
      .replace(/[*_`]/g, "")
      .trim();
    if (!line) continue;
    const cleaned = cleanLead(line);
    if (cleaned.length >= 40) return clip ? metaDescription(cleaned) : cleaned;
  }
  return clip ? metaDescription(summary || body) : cleanLead(summary || body);
}

/** Section, topic and author descriptions: a real standfirst when the newsroom wrote one, otherwise a full sentence. */
export function sectionMetaDescription(cat: { slug: string; name: string; description?: string | null }) {
  const stored = cat.description?.replace(/\s+/g, " ").trim() ?? "";
  return metaDescription(stored.length >= 120 ? stored : sectionBlurb(cat.slug, cat.name));
}

export function authorMetaDescription(name: string, bio?: string | null) {
  const stored = bio?.replace(/\s+/g, " ").trim() ?? "";
  return metaDescription(stored.length >= 120 ? stored : authorBlurb(name));
}

export function topicMetaDescription(name: string) {
  return metaDescription(topicBlurb(name));
}

/**
 * A section or topic page as a collection of stories, with the breadcrumb that leads to it.
 * Gives search engines the page's name and its newest stories in order.
 */
export function collectionLd({ name, url, description, stories }: { name: string; url: string; description?: string; stories: { title: string; slug: string; category: { slug: string } | null }[] }) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": url,
        name,
        url,
        description,
        inLanguage: "en",
        isPartOf: { "@id": siteUrl("/#website") },
        publisher: { "@id": orgId() },
        mainEntity: {
          "@type": "ItemList",
          itemListElement: stories.slice(0, 10).map((s, i) => ({ "@type": "ListItem", position: i + 1, url: siteUrl(`/${s.category?.slug ?? "news"}/${s.slug}`), name: s.title })),
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: siteUrl("/") },
          { "@type": "ListItem", position: 2, name, item: url },
        ],
      },
      websiteLd(),
      publisherLd(),
    ],
  };
}

/** JSON for a <script type="application/ld+json">, safe to put inside HTML. */
export function ldJson(data: object) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

/** Lets feed readers find the RSS feed from any page. */
export const RSS_ALTERNATE = { "application/rss+xml": [{ url: "/feed.xml", title: SITE_NAME }] };

/**
 * Used when a page calls notFound(). The missing page's own metadata has to say this too:
 * otherwise the browser puts the homepage title back after the page loads.
 * Leaving robots empty overrides the site-wide index tag while letting Next.js emit a single noindex tag.
 */
export const NOT_FOUND_METADATA: Metadata = {
  title: "Page not found",
  description: NOT_FOUND_DESCRIPTION,
  robots: "",
};

/** Large pictures in Google Discover and Top Stories, and full-length snippets. */
export const ROBOTS: Metadata["robots"] = {
  index: true,
  follow: true,
  "max-image-preview": "large",
  "max-snippet": -1,
  "max-video-preview": -1,
  googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
};

type PageMeta = {
  title: string;
  /** Use the title as it is, without " | Report Focus News" after it. */
  absoluteTitle?: boolean;
  description?: string;
  /** Site path of the page's one true address, e.g. "/politics". */
  path: string;
  image?: { url: string; alt?: string | null } | null;
  noindex?: boolean;
  /**
   * Tell Googlebot-News not to include this page in Google News.
   * Set on section hubs, tag pages, author pages and utility pages — anywhere that
   * is not itself an article. Google News should only surface article content.
   */
  noNewsIndex?: boolean;
  openGraph?: NonNullable<Metadata["openGraph"]>;
};

/**
 * Title, description, canonical link and share previews (WhatsApp, Facebook, X) for a page.
 * A page's own openGraph replaces the site default, so this rebuilds every field each time.
 */
export function pageMeta({ title, absoluteTitle, description, path, image, noindex, noNewsIndex, openGraph }: PageMeta): Metadata {
  // Story photos are cropped to 1200×630. Anything we cannot crop, including SVGs, uses the branded card.
  const social = image?.url ? socialImagePath(image.url) : null;
  const images = social
    ? [{ url: social, width: SOCIAL_WIDTH, height: SOCIAL_HEIGHT, alt: image?.alt ?? title }]
    : image?.url && !/\.svg($|\?)/i.test(image.url)
      ? [{ url: image.url, alt: image.alt ?? title }]
      : [SHARE_IMAGE];
  // The homepage canonical is written in the page itself. Next drops the trailing slash on "/".
  // Never pair noindex with a canonical URL: conflicting signals can leak noindex onto the canonical target.
  const home = path === "/";
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    // A page's alternates replace the site's, so the RSS feed link is repeated here.
    alternates: { ...(home || noindex ? {} : { canonical: path }), types: RSS_ALTERNATE },
    robots: noindex ? { index: false, follow: true } : ROBOTS,
    // Custom crawler directives must be separate meta tags, not nested in googleBot.
    ...(noNewsIndex ? { other: { "googlebot-news": "noindex" } } : {}),
    openGraph: { siteName: SITE_NAME, locale: OG_LOCALE, type: "website", title, description, ...(home ? {} : { url: path }), ...openGraph, images },
    twitter: { card: "summary_large_image", site: TWITTER_HANDLE, title, description, images },
  };
}

/** Plain-text word count of a Markdown story body, for Article structured data. */
export function markdownWordCount(body: string) {
  const plain = body
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`~|]+/g, " ")
    .trim();
  return plain ? plain.split(/\s+/).length : 0;
}

/** "45", "4:12", or "1:02:30" as an ISO 8601 duration for VideoObject structured data. */
export function isoDuration(d: string | null | undefined) {
  if (!d) return undefined;
  const trimmed = d.trim();
  if (!/^\d+(?::\d{1,2}){0,2}$/.test(trimmed)) return undefined;
  const parts = trimmed.split(":").map(Number);
  if (parts.some((n) => !Number.isFinite(n) || n < 0)) return undefined;
  const [h, m, sec] = parts.length === 3 ? parts : parts.length === 2 ? [0, parts[0], parts[1]] : [0, 0, parts[0]];
  if (h === 0 && m === 0 && sec === 0) return undefined;
  return `PT${h ? `${h}H` : ""}${m ? `${m}M` : ""}${sec || (!h && !m) ? `${sec}S` : ""}`;
}

/** BreadcrumbList structured data from ordered trail items. */
export function breadcrumbLd(items: { name: string; url?: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      ...(item.url ? { item: item.url } : {}),
    })),
  };
}

/** Standing or utility WebPage (AboutPage, ContactPage, WebPage) with its breadcrumb. */
export function webPageLd({
  type = "WebPage",
  name,
  url,
  description,
  breadcrumbName,
}: {
  type?: "WebPage" | "AboutPage" | "ContactPage";
  name: string;
  url: string;
  description?: string;
  breadcrumbName?: string;
}) {
  const isOrgPage = type === "AboutPage" || type === "ContactPage";
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": type,
        "@id": url,
        name,
        url,
        description,
        inLanguage: "en",
        isPartOf: { "@id": siteUrl("/#website") },
        ...(isOrgPage ? { mainEntity: { "@id": orgId() } } : { publisher: { "@id": orgId() } }),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: siteUrl("/") },
          { "@type": "ListItem", position: 2, name: breadcrumbName ?? name, item: url },
        ],
      },
      websiteLd(),
      isOrgPage ? organizationLd() : publisherLd(),
    ],
  };
}

/** Path with ?page=N added after the first page, so each page of a list is its own canonical address. */
export function pagedPath(path: string, page: number) {
  return page > 1 ? `${path}?page=${page}` : path;
}

/** Adds ", Page N" after page 1 so paginated listings never share duplicate title tags. */
export function pagedTitle(title: string, page: number) {
  return page > 1 ? `${title}, Page ${page}` : title;
}

/** Prefixes "Page N — " after page 1 so paginated listings never share duplicate meta descriptions. */
export function pagedDescription(description: string, page: number) {
  return page > 1 ? metaDescription(`Page ${page} — ${description}`) : description;
}
