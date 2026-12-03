import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { VideoWatch } from "@/components/VideoWatch";
import { storiesOfKind } from "@/lib/queries";
import { collectionLd, isWireByline, ldJson, pageMeta } from "@/lib/seo";
import { SITE_NAME } from "@/lib/site";
import { db } from "@/db";
import { articles } from "@/db/schema";
import { eq } from "drizzle-orm";
import { siteUrl } from "@/lib/utils";

const DESCRIPTION = "Watch the latest video reporting from Report Focus News on Zimbabwe, South Africa and Africa.";

export async function generateMetadata(): Promise<Metadata> {
  // An empty video page is thin content, so it stays out of search results until there is an indexable video.
  const hasVideo = (await storiesOfKind(["video"], 10)).some((v) => !isWireByline(v.author.name));
  return pageMeta({ title: "Video", description: DESCRIPTION, path: "/video", noindex: !hasVideo, noNewsIndex: true });
}

/** Video hub: the newest video in the player, then the rest. */
export default async function VideoHub() {
  const videos = await storiesOfKind(["video"], 13);
  const [first, ...rest] = videos;
  if (!first) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <h1 className="headline text-3xl">No videos yet</h1>
        <p className="mt-3 text-muted">Published videos will appear here.</p>
      </div>
    );
  }
  const full = await db.select({ videoUrl: articles.videoUrl }).from(articles).where(eq(articles.id, first.id)).get();
  const ld = collectionLd({ name: "Video", url: siteUrl("/video"), description: DESCRIPTION, stories: videos });
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(ld) }} />
      <h1 className="sr-only">Video</h1>
      <div className="bg-teal-deep">
        <div className="mx-auto max-w-[1280px] px-4 pt-4 md:px-6">
          <Breadcrumbs dark items={[{ label: SITE_NAME, href: "/" }, { label: "Video" }]} />
        </div>
      </div>
      <VideoWatch
        headingLevel="h2"
        video={{ ...first, videoUrl: full?.videoUrl ?? null, categoryName: first.category?.name }}
        upNext={rest.slice(0, 5)}
        more={rest.slice(5)}
      />
    </>
  );
}
