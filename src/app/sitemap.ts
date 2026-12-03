import type { MetadataRoute } from "next";
import { unstable_cache } from "next/cache";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { articles, categories, users } from "@/db/schema";
import { donateUrl } from "@/lib/ads";
import { emailIsLive } from "@/lib/email";
import { allCategories, isLive } from "@/lib/queries";
import { absoluteUrl, hasPublicAuthorProfile, isWireByline } from "@/lib/seo";
import { INFO_PAGES } from "@/lib/site";
import { topicIndex } from "@/lib/topic-index";
import { siteUrl } from "@/lib/utils";
import { whatsappChannelUrl } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

// One sitemap file holds up to 50,000 addresses; leave room for sections, authors and topic hubs.
const MAX_STORIES = 45_000;
const isBitmapImage = (url: string | null) => !!url && !/\.svg($|\?)/i.test(url);

const buildSitemap = unstable_cache(
  async (): Promise<MetadataRoute.Sitemap> => {
    const [cats, stories] = await Promise.all([
      allCategories(),
      db
        .select({
          slug: articles.slug,
          kind: articles.kind,
          section: categories.slug,
          heroImage: articles.heroImage,
          tags: articles.tags,
          updatedAt: articles.updatedAt,
          author: { slug: users.slug, name: users.name },
        })
        .from(articles)
        .leftJoin(categories, eq(categories.id, articles.categoryId))
        .innerJoin(users, eq(users.id, articles.authorId))
        .where(isLive())
        .orderBy(desc(articles.publishedAt))
        .limit(MAX_STORIES),
    ]);

    // Newest change per section and per writer.
    const newest = (map: Map<string, Date>, key: string, d: Date) => {
      const was = map.get(key);
      if (!was || d > was) map.set(key, d);
    };
    const bySection = new Map<string, Date>();
    const byWriter = new Map<string, Date>();
    const sectionSlugs = new Set(cats.map((c) => c.slug));
    let latest: Date | undefined;
    let latestVideo: Date | undefined;
    const listed = stories.filter((s) => !isWireByline(s.author.name));
    // Reuse the single stories query to compute eligible topic hubs instead of scanning the articles table twice.
    const byTag = topicIndex(listed);

    for (const s of listed) {
      if (!latest || s.updatedAt > latest) latest = s.updatedAt;
      if (s.kind === "video" && (!latestVideo || s.updatedAt > latestVideo)) latestVideo = s.updatedAt;
      if (s.section) newest(bySection, s.section, s.updatedAt);
      // Desk bylines, wire copy and unconfirmed username accounts have no profile worth listing.
      if (hasPublicAuthorProfile(s.author)) newest(byWriter, s.author.slug, s.updatedAt);
    }

    const iso = (d?: Date) => d?.toISOString();

    return [
      // The same address as the homepage's canonical link, including the trailing slash.
      { url: siteUrl("/"), lastModified: iso(latest) },
      { url: siteUrl("/latest"), lastModified: iso(latest) },
      ...(latestVideo ? [{ url: siteUrl("/video"), lastModified: iso(latestVideo) }] : []),
      ...cats
        .filter((c) => bySection.has(c.slug))
        .map((c) => ({ url: siteUrl(`/${c.slug}`), lastModified: iso(bySection.get(c.slug)) })),
      // Every live story's canonical URL is /{section}/{slug}; /live/{slug} is a noindex companion timeline.
      ...listed.map((s) => ({
        url: siteUrl(`/${s.section ?? "news"}/${s.slug}`),
        lastModified: iso(s.updatedAt),
        images: isBitmapImage(s.heroImage) ? [absoluteUrl(s.heroImage!)] : undefined,
      })),
      ...[...byWriter].map(([slug, d]) => ({ url: siteUrl(`/author/${slug}`), lastModified: iso(d) })),
      ...[...byTag]
        .filter(([slug]) => !sectionSlugs.has(slug))
        .map(([slug, t]) => ({ url: siteUrl(`/tag/${encodeURIComponent(slug)}`), lastModified: iso(t.at) })),
      ...Object.entries(INFO_PAGES)
        .filter(([slug, page]) => !page.noindex && !sectionSlugs.has(slug))
        .map(([slug]) => ({ url: siteUrl(`/${slug}`) })),
      ...(emailIsLive() ? [{ url: siteUrl("/newsletters") }] : []),
      ...(whatsappChannelUrl() ? [{ url: siteUrl("/whatsapp") }] : []),
      ...(donateUrl() ? [{ url: siteUrl("/support") }] : []),
      { url: siteUrl("/elections/south-africa-2026") },
    ];
  },
  ["sitemap-xml"],
  { revalidate: 300 },
);

/**
 * Every public story, section, writer, topic hub and standing page search engines should index.
 * Cached for 5 minutes so repeated crawler hits never overload the database or time out.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return buildSitemap();
}
