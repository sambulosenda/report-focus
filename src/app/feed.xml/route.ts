import { latestStories } from "@/lib/queries";
import { absoluteUrl, cleanLead, isWireByline } from "@/lib/seo";
import { HOME_DESCRIPTION, SITE_NAME } from "@/lib/site";
import { siteUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

const esc = (s: string) => s.replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]!);

export async function GET() {
  const stories = (await latestStories(100)).filter((s) => !isWireByline(s.author.name)).slice(0, 50);
  const lastBuildDate = stories[0]?.publishedAt?.toUTCString() ?? new Date().toUTCString();
  const items = stories
    .map((s) => {
      const link = esc(siteUrl(`/${s.category?.slug ?? "news"}/${s.slug}`));
      const summary = cleanLead(s.summary);
      const media = s.heroImage ? `<media:content url="${esc(absoluteUrl(s.heroImage))}" medium="image" />` : "";
      return `<item><title>${esc(s.title)}</title><link>${link}</link><guid isPermaLink="true">${link}</guid><description>${esc(summary)}</description>${
        s.category ? `<category>${esc(s.category.name)}</category>` : ""
      }${s.publishedAt ? `<pubDate>${s.publishedAt.toUTCString()}</pubDate>` : ""}${media}</item>`;
    })
    .join("");
  const selfUrl = esc(siteUrl("/feed.xml"));
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/"><channel><title>${esc(SITE_NAME)}</title><link>${esc(siteUrl("/"))}</link><atom:link href="${selfUrl}" rel="self" type="application/rss+xml" /><description>${esc(HOME_DESCRIPTION)}</description><language>en</language><lastBuildDate>${lastBuildDate}</lastBuildDate>${items}</channel></rss>`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, max-age=300" } });
}
