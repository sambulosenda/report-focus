import type { MetadataRoute } from "next";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { articles, categories, liveUpdates, users } from "@/db/schema";
import { donateUrl } from "@/lib/ads";
import { allCategories, isLive } from "@/lib/queries";
import { absoluteUrl, hasPublicAuthorProfile, isWireByline } from "@/lib/seo";
import { INFO_PAGES } from "@/lib/site";
import { indexedTopics } from "@/lib/topic-queries";
import { siteUrl } from "@/lib/utils";
import { whatsappChannelUrl } from "@/lib/whatsapp";
import { emailIsLive } from "@/lib/email";

export const dynamic = "force-dynamic";

// One sitemap file holds up to 50,000 addresses; leave room for sections and authors.
const MAX_STORIES = 45_000;

/**
 * Every public story, section, writer, topic hub and standing page search engines should index.
 * Each list page is dated by its newest story. Google ignores change frequency and priority, so they are left out.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [cats, stories, liveRows] = await Promise.all([
    allCategories(),
    db
      .select({
        id: articles.id,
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
    db
      .select({ articleId: liveUpdates.articleId, lastAt: sql<number | null>`max(${liveUpdates.createdAt})` })
      .from(liveUpdates)
      .groupBy(liveUpdates.articleId),
  ]);

  // Newest change per section and per writer.
  const newest = (map: Map<string, Date>, key: string, d: Date) => {
    const was = map.get(key);
    if (!was || d > was) map.set(key, d);
  };
  const bySection = new Map<string, Date>();
  const byWriter = new Map<string, Date>();
  const liveLastUpdate = new Map<number, Date>();
  for (const r of liveRows) {
    if (r.lastAt) liveLastUpdate.set(r.articleId, new Date(Number(r.lastAt) * 1000));
  }
  const byTag = await indexedTopics();
  const sectionSlugs = new Set(cats.map((c) => c.slug));
  let latest: Date | undefined;
  let latestVideo: Date | undefined;
  const listed = stories.filter((s) => !isWireByline(s.author.name));
  for (const s of listed) {
    if (!latest || s.updatedAt > latest) latest = s.updatedAt;
    if (s.kind === "video" && (!latestVideo || s.updatedAt > latestVideo)) latestVideo = s.updatedAt;
    if (s.section) newest(bySection, s.section, s.updatedAt);
    // Desk bylines, wire copy and unconfirmed username accounts have no profile worth listing.
    if (hasPublicAuthorProfile(s.author)) newest(byWriter, s.author.slug, s.updatedAt);
  }

  return [
    // The same address as the homepage's canonical link, including the trailing slash.
    { url: siteUrl("/"), lastModified: latest },
    { url: siteUrl("/latest"), lastModified: latest },
    ...(latestVideo ? [{ url: siteUrl("/video"), lastModified: latestVideo }] : []),
    ...cats
      .filter((c) => bySection.has(c.slug))
      .map((c) => ({ url: siteUrl(`/${c.slug}`), lastModified: bySection.get(c.slug) })),
    ...listed.map((s) => ({
      url: siteUrl(`/${s.section ?? "news"}/${s.slug}`),
      lastModified: s.updatedAt,
      images: s.heroImage ? [absoluteUrl(s.heroImage)] : undefined,
    })),
    ...listed
      .filter((s) => s.kind === "live" && liveLastUpdate.has(s.id))
      .map((s) => {
        const updateAt = liveLastUpdate.get(s.id)!;
        return { url: siteUrl(`/live/${s.slug}`), lastModified: updateAt > s.updatedAt ? updateAt : s.updatedAt };
      }),
    ...[...byWriter].map(([slug, d]) => ({ url: siteUrl(`/author/${slug}`), lastModified: d })),
    ...[...byTag].filter(([slug]) => !sectionSlugs.has(slug))
      .map(([slug, t]) => ({ url: siteUrl(`/tag/${encodeURIComponent(slug)}`), lastModified: t.at })),
    ...Object.entries(INFO_PAGES)
      .filter(([slug, page]) => !page.noindex && !sectionSlugs.has(slug))
      .map(([slug]) => ({ url: siteUrl(`/${slug}`) })),
    ...(emailIsLive() ? [{ url: siteUrl("/newsletters") }] : []),
    ...(whatsappChannelUrl() ? [{ url: siteUrl("/whatsapp") }] : []),
    ...(donateUrl() ? [{ url: siteUrl("/support") }] : []),
    { url: siteUrl("/elections/south-africa-2026") },
  ];
}
