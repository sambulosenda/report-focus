import type { Metadata } from "next";
import Link from "next/link";
import { excerpt, formatTime, siteUrl } from "@/lib/utils";
import { ldJson, organizationLd, pageMeta, websiteLd } from "@/lib/seo";
import { tagHref, tagName, tagSlug } from "@/lib/tags";
import { indexedTopics } from "@/lib/topic-queries";
import { HOME_DESCRIPTION, HOME_TITLE, orderSections } from "@/lib/site";
import { AdSlot } from "@/components/AdSlot";
import { NewsletterBand } from "@/components/NewsletterForm";
import { emailIsLive } from "@/lib/email";
import { WhatsAppJoin } from "@/components/WhatsAppJoin";
import {
  Kicker,
  NumberedList,
  OpinionStory,
  ResponsiveStackStory,
  SectionBlock,
  SectionTitle,
  StoryImage,
  VideoCard,
  storyHref,
} from "@/components/Story";
import {
  allCategories,
  currentLiveStory,
  homeTop,
  newestLiveUpdate,
  mostRead,
  relatedStories,
  sectionRails,
  storiesOfKind,
  trendingTags,
} from "@/lib/queries";

export async function generateMetadata(): Promise<Metadata> {
  const { lead } = await homeTop(5);
  return pageMeta({
    title: HOME_TITLE,
    absoluteTitle: true,
    description: HOME_DESCRIPTION,
    path: "/",
    image: lead?.heroImage ? { url: lead.heroImage, alt: lead.heroAlt } : null,
  });
}

/** Tells Google and AI answer engines the site's name, who publishes it and the newsroom's policies. */
function siteLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [websiteLd(), organizationLd()],
  };
}

export default async function HomePage() {
  const [front, popular, rawCats, videos, opinion, live, rawChips, indexed] = await Promise.all([
    homeTop(5),
    mostRead(15),
    allCategories(),
    storiesOfKind(["video"], 5),
    storiesOfKind(["analysis", "opinion", "explainer"], 3),
    currentLiveStory(),
    trendingTags(12),
    indexedTopics(),
  ]);
  const cats = orderSections(rawCats);
  const sectionSlugs = new Set(cats.map((c) => c.slug));
  const indexedSet = new Set(indexed.map(([s]) => s));
  const chips = rawChips
    .map((c) => {
      const slug = tagSlug(c.slug);
      return { ...c, slug, href: sectionSlugs.has(slug) ? `/${slug}` : indexedSet.has(slug) ? tagHref(slug) : null };
    })
    .filter((c): c is { slug: string; label: string; href: string } => c.href !== null)
    .slice(0, 6);

  const { lead } = front;
  const stack = front.stack.filter((s) => s !== undefined);
  if (!lead) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <h1 className="headline text-3xl">No stories yet</h1>
        <p className="mt-3 text-muted">Published stories will appear here.</p>
      </div>
    );
  }

  const shown = new Set(stack.map((s) => s.id));
  const aboveFold = new Set([lead.id, ...shown]);
  const bullets = (await relatedStories(lead.id, lead.categoryId, lead.tags, 2 + stack.length, "video")).filter((s) => !shown.has(s.id)).slice(0, 2);
  // Keep Top Stories distinct from the lead and left-hand headline stack above the fold.
  const distinctPopular = popular.filter((s) => !aboveFold.has(s.id));
  const top = (distinctPopular.length >= 5 ? distinctPopular : popular).slice(0, 8);
  // When the live story is already the lead, point to its newest post instead of repeating the headline.
  const liveLatest = live && live.id === lead.id ? await newestLiveUpdate(live.id) : undefined;

  const rails = await sectionRails(cats, 4);
  const blocks = cats.map((c) => ({ cat: c, stories: rails.get(c.id) ?? [] })).filter((b) => b.stories.length > 0);
  const row1 = blocks.slice(0, 3);
  const extra = blocks.slice(3);
  // Avoid single-story stub cards in the secondary grid when plenty of fuller desks exist, and balance 3-column rows.
  const fuller = extra.filter((b) => b.stories.length >= 2);
  const candidateRow2 = fuller.length >= 3 ? fuller : extra;
  const row2 = candidateRow2.length > 6 ? candidateRow2.slice(0, Math.floor(candidateRow2.length / 3) * 3) : candidateRow2;

  return (
    <>
      <link rel="canonical" href={siteUrl("/")} />
      <meta property="og:url" content={siteUrl("/")} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(siteLd()) }} />

      {chips.length > 0 && (
        <div className="relative border-b border-line">
          <div className="no-scrollbar mx-auto flex max-w-[1280px] items-center gap-5 overflow-x-auto px-4 py-2.5 pr-10 md:flex-wrap md:overflow-visible md:px-6">
            <span className="flex-none text-xs font-extrabold uppercase tracking-[0.08em] text-muted">Full coverage</span>
            {chips.map((c) => (
              <Link
                key={c.slug}
                href={c.href}
                className="flex-none py-1 text-[13px] font-semibold text-ink hover:underline"
              >
                {tagName(c.label)}
              </Link>
            ))}
          </div>
          <span aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-white to-transparent md:hidden" />
        </div>
      )}

      <div className="mx-auto max-w-[1280px] px-4 pb-0 pt-4 md:px-6 md:pb-[52px] md:pt-[26px]">
        <h1 className="sr-only">Report Focus News — Zimbabwe, South Africa and Africa News</h1>
        <section className="grid gap-y-5 md:grid-cols-2 md:gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.1fr)_minmax(0,1.1fr)]">
          {/* Lead story */}
          <article className="flex min-w-0 flex-col gap-2.5 md:col-span-2 md:gap-3 lg:order-2 lg:col-span-1">
            {lead.heroImage ? (
              <Link href={storyHref(lead)} aria-label={lead.title} className="relative -mx-4 block md:mx-0">
                <StoryImage story={lead} priority fallbackAlt sizes="(min-width: 1280px) 600px, (min-width: 1024px) 48vw, 100vw" />
                {lead.kind === "live" && <LiveBadge className="absolute left-3 top-3 md:left-3.5 md:top-3.5" />}
              </Link>
            ) : (
              lead.kind === "live" && <LiveBadge className="self-start" />
            )}
            <Kicker story={lead} />
            <h2>
              <Link href={storyHref(lead)} className="story-title headline block text-[30px] leading-[1.12] tracking-[-0.01em] md:text-[44px] md:leading-[1.06] md:tracking-[-0.015em]">
                {lead.title}
              </Link>
            </h2>
            {lead.summary && <p className="text-base leading-normal text-ink-2 md:text-lg md:leading-[1.55]">{lead.summary}</p>}
            {bullets.length > 0 && (
              <ul className="flex flex-col md:mt-0.5 md:gap-[9px]">
                {bullets.map((b) => (
                  <li key={b.id} className="border-t border-line md:border-0">
                    <Link href={storyHref(b)} className="story-title headline flex min-h-11 items-center text-base leading-[1.28] md:min-h-0 md:items-start md:text-lg md:leading-[1.3]">
                      {b.title}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {live && (live.id !== lead.id || liveLatest) && (
              <Link
                href={liveLatest ? `/live/${live.slug}#update-${liveLatest.id}` : storyHref(live)}
                className="story-link group mt-2 flex items-baseline gap-2.5 border-t border-line pt-3 md:mt-1.5"
              >
                <span className="kicker inline-flex flex-none items-center gap-1.5">
                  <span className="live-dot h-[7px] w-[7px] rounded-full bg-brand" aria-hidden />
                  Live
                </span>
                {liveLatest && <time dateTime={liveLatest.createdAt.toISOString()} className="flex-none text-[13px] font-bold text-muted tabular">{formatTime(liveLatest.createdAt)}</time>}
                <span className="story-title text-[15px] font-semibold leading-snug text-ink">{liveLatest ? liveLatest.title || excerpt(liveLatest.body) : live.title}</span>
              </Link>
            )}
          </article>

          {/* Headline stack: single DOM list styled as thumbnails on phones and stacked cards on desktop */}
          <div className="flex min-w-0 flex-col lg:order-1">
            {stack.map((s, i) => (
              <ResponsiveStackStory key={s.id} story={s} withDesktopImage={i === 0} size={i === 0 ? "lg" : "md"} hideOnMobile={i >= 4} />
            ))}
          </div>

          {/* Top stories */}
          <aside className="min-w-0 lg:order-3" aria-labelledby="top-stories">
            <SectionTitle id="top-stories">Top Stories</SectionTitle>
            <NumberedList stories={top} />
          </aside>
        </section>
      </div>

      {videos.length > 0 && (
        <section aria-labelledby="trending-videos" className="mt-7 bg-teal pb-6 pt-[22px] text-white md:mt-0 md:pb-10 md:pt-9">
          <div className="mx-auto max-w-[1280px] md:px-6">
            <div className="mb-3.5 flex items-baseline justify-between px-4 md:mb-[18px] md:px-0">
              <h2 id="trending-videos" className="text-xl font-extrabold md:text-[22px]">Trending videos</h2>
              <Link href="/video" className="inline-flex min-h-11 items-center text-[13px] font-bold text-white hover:underline md:min-h-0 md:text-sm">
                See all
              </Link>
            </div>
            <div className="no-scrollbar flex gap-3 overflow-x-auto px-4 md:grid md:grid-cols-[repeat(auto-fit,minmax(210px,1fr))] md:gap-5 md:overflow-visible md:px-0">
              {videos.map((v) => (
                <VideoCard key={v.id} story={v} className="w-[240px] flex-none md:w-auto" />
              ))}
            </div>
          </div>
        </section>
      )}

      {row1.length > 0 && (
        <div className="mx-auto grid max-w-[1280px] gap-10 px-4 pb-2 pt-6 md:grid-cols-[repeat(auto-fit,minmax(300px,1fr))] md:px-6 md:pt-12">
          {row1.map(({ cat, stories }) => (
            <SectionBlock key={cat.id} title={cat.name} href={`/${cat.slug}`} stories={stories} />
          ))}
        </div>
      )}

      <AdSlot placement="home" className="mx-auto mt-8 max-w-[970px] px-4 md:mt-4 md:px-6" />

      {opinion.length > 0 && (
        <section aria-labelledby="opinion" className="mx-auto mt-6 max-w-[1280px] px-4 md:mt-10 md:px-6">
          <div className="flex flex-col gap-1.5 md:gap-5">
            <SectionTitle id="opinion">Analysis &amp; Opinion</SectionTitle>
            <div className="flex flex-col md:grid md:grid-cols-[repeat(auto-fit,minmax(240px,1fr))] md:gap-6">
              {opinion.map((o) => (
                <OpinionStory key={o.id} story={o} />
              ))}
            </div>
          </div>
        </section>
      )}

      {row2.length > 0 && (
        <div className="mx-auto grid max-w-[1280px] gap-10 px-4 pb-6 pt-6 md:grid-cols-[repeat(auto-fit,minmax(300px,1fr))] md:px-6 md:pb-16 md:pt-10">
          {row2.map(({ cat, stories }) => (
            <SectionBlock key={cat.id} title={cat.name} href={`/${cat.slug}`} stories={stories} layout="thumb" />
          ))}
        </div>
      )}

      <div className="mb-7 md:mb-0">
        {emailIsLive() && <NewsletterBand />}
        <WhatsAppJoin placement="home" standalone={!emailIsLive()} />
      </div>
    </>
  );
}

function LiveBadge({ className }: { className: string }) {
  return (
    <span className={`${className} inline-flex items-center gap-1.5 bg-brand px-2 py-1 text-[11px] font-extrabold tracking-[0.06em] text-white md:px-2.5 md:py-[5px] md:text-xs`}>
      <span className="live-dot h-1.5 w-1.5 rounded-full bg-white md:h-[7px] md:w-[7px]" aria-hidden />
      LIVE
    </span>
  );
}
