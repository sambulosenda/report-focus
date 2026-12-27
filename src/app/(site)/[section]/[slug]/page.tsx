import { CorrectionHistory } from "@/components/CorrectionHistory";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { permanentRedirect } from "next/navigation";
import { AdSlot } from "@/components/AdSlot";
import { Avatar } from "@/components/Avatar";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { FollowCard } from "@/components/FollowCard";
import { storyFollowList } from "@/lib/following";
import { LiveBadge } from "@/components/LiveBadge";
import { NewsletterCard } from "@/components/NewsletterForm";
import { emailIsLive } from "@/lib/email";
import { ReadingProgress } from "@/components/ReadingProgress";
import { ShareButtons } from "@/components/ShareButtons";
import { SaveArticleButton } from "@/components/SavedArticles";
import { SupportCard } from "@/components/SupportCard";
import { CardStory, NumberedList, SectionTitle } from "@/components/Story";
import { VideoWatch } from "@/components/VideoWatch";
import { ViewBeacon } from "@/components/ViewBeacon";
import { KIND_LABEL } from "@/db/schema";
import { inlineAdHtml } from "@/lib/ads";
import { correctionsFor } from "@/lib/corrections";
import { canOptimize } from "@/lib/images";
import { unseen } from "@/lib/home";
import { redirectLegacyOrNotFound } from "@/lib/legacy-redirect";
import { renderMarkdownWithBreaks } from "@/lib/markdown";
import { allCategories, liveUpdatesFor, mostRead, publicArticle, relatedStories, storiesOfKind } from "@/lib/queries";
import { indexedTopics } from "@/lib/topic-queries";
import {
  absoluteUrl,
  authorLd,
  breadcrumbLd,
  bylineName,
  hasPublicAuthorProfile,
  isoDuration,
  isWireByline,
  ldJson,
  markdownWordCount,
  NOT_FOUND_METADATA,
  pageMeta,
  publisherLd,
  SHARE_IMAGE,
  storyDescription,
} from "@/lib/seo";
import { SITE_NAME } from "@/lib/site";
import { smartQuotes } from "@/lib/typography";
import { tagHref, tagName, tagSlug } from "@/lib/tags";
import { excerpt, formatDateTime, formatTime, readingTime, siteUrl, timeAgo } from "@/lib/utils";
import { videoEmbedUrl } from "@/lib/video";

type Props = { params: Promise<{ section: string; slug: string }> };

// No stories are built ahead of time: each is built on its first visit, then cached like every reader page.
export const generateStaticParams = () => [];

/** A story's tags as a list, without the placeholder "sample" tag. */
function storyTags(tags: string) {
  return tags.split(",").map((t) => t.trim()).filter((t) => t && t.toLowerCase() !== "sample");
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const row = await publicArticle((await params).slug);
  if (!row) return NOT_FOUND_METADATA;
  const { article, category, author } = row;
  return pageMeta({
    title: article.title,
    // Google cuts titles at about 65 characters, so a long headline goes without the site name after it.
    absoluteTitle: article.title.length + ` | ${SITE_NAME}`.length > 65,
    description: storyDescription(article.summary, article.body),
    noindex: isWireByline(author.name),
    path: `/${category?.slug ?? "news"}/${article.slug}`,
    image: article.heroImage ? { url: article.heroImage, alt: article.heroAlt } : null,
    openGraph:
      article.kind === "video"
        ? { type: "video.other" }
        : {
            type: "article",
            publishedTime: article.publishedAt?.toISOString(),
            modifiedTime: article.updatedAt.toISOString(),
            ...(hasPublicAuthorProfile(author) ? { authors: [siteUrl(`/author/${author.slug}`)] } : {}),
            section: category?.name,
            tags: storyTags(article.tags),
          },
  });
}

export default async function ArticlePage({ params }: Props) {
  const { section, slug } = await params;
  const row = await publicArticle(slug);
  if (!row) return redirectLegacyOrNotFound(`/${section}/${slug}`);
  const { article, category, author } = row;
  const canonicalSection = category?.slug ?? "news";
  if (section !== canonicalSection) permanentRedirect(`/${canonicalSection}/${article.slug}`);

  const url = siteUrl(`/${canonicalSection}/${article.slug}`);
  // Lets Google show "Report Focus News › Zimbabwe" above the story in results.
  const crumbsLd = breadcrumbLd([
    { name: SITE_NAME, url: siteUrl("/") },
    ...(category ? [{ name: category.name, url: siteUrl(`/${category.slug}`) }] : []),
    { name: article.title },
  ]);

  if (article.kind === "video") {
    const videos = (await storiesOfKind(["video"], 10)).filter((v) => v.id !== article.id);
    const moreVideos = videos.slice(5, 9);
    const embed = article.videoUrl ? videoEmbedUrl(article.videoUrl) : null;
    const hasPlayableUrl = Boolean(embed || article.videoUrl);
    const videoLd = hasPlayableUrl
      ? {
          "@context": "https://schema.org",
          "@type": "VideoObject",
          name: article.title,
          description: storyDescription(article.summary, article.body, false) || article.title,
          thumbnailUrl: [absoluteUrl(article.heroImage ?? SHARE_IMAGE.url)],
          uploadDate: article.publishedAt?.toISOString(),
          duration: isoDuration(article.videoDuration),
          embedUrl: embed ?? undefined,
          contentUrl: article.videoUrl && !embed ? absoluteUrl(article.videoUrl) : undefined,
          url,
          mainEntityOfPage: { "@type": "WebPage", "@id": url },
          author: [authorLd(author)],
          publisher: publisherLd(),
          inLanguage: "en",
        }
      : {
          "@context": "https://schema.org",
          "@type": "NewsArticle",
          headline: article.title,
          description: storyDescription(article.summary, article.body, false) || article.title,
          image: [absoluteUrl(article.heroImage ?? SHARE_IMAGE.url)],
          datePublished: article.publishedAt?.toISOString(),
          dateModified: article.updatedAt.toISOString(),
          author: [authorLd(author)],
          publisher: publisherLd(),
          mainEntityOfPage: { "@type": "WebPage", "@id": url },
          url,
          articleSection: category?.name,
          inLanguage: "en",
          isAccessibleForFree: true,
        };
    return (
      <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(videoLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(crumbsLd) }} />
      <ViewBeacon articleId={article.id} />
      <div className="bg-teal-deep">
        <div className="mx-auto max-w-[1280px] px-4 pt-4 md:px-6">
          <Breadcrumbs
            dark
            items={[
              { label: SITE_NAME, href: "/" },
              ...(category ? [{ label: category.name, href: `/${category.slug}` }] : []),
              { label: article.title },
            ]}
          />
        </div>
      </div>
      <div className="mx-auto max-w-[1280px] px-4"><SaveArticleButton id={article.id} title={article.title} href={`/${canonicalSection}/${article.slug}`} /></div>
      <VideoWatch
        video={{ ...article, categoryName: category?.name, author: { name: author.name, slug: author.slug } }}
        upNext={videos.slice(0, 5)}
        more={moreVideos.length ? moreVideos : await relatedStories(article.id, article.categoryId, article.tags, 4)}
        moreTitle={moreVideos.length ? "More videos" : `More from ${category?.name ?? SITE_NAME}`}
      />
      <div className="mx-auto max-w-[820px] px-4"><CorrectionHistory articleId={article.id} /></div>
      <div className="mx-auto max-w-[820px] px-4"><FollowCard list={storyFollowList(article.id)} title="Follow this story" description="Get a weekday email when this story changes or new live updates are posted. Confirm your email to start; unsubscribe at any time." /></div>
      </>
    );
  }

  const [related, mostReadNow, updates, corrections, indexed, cats] = await Promise.all([
    relatedStories(article.id, article.categoryId, article.tags),
    mostRead(10),
    article.kind === "live" ? liveUpdatesFor(article.id) : Promise.resolve([]),
    correctionsFor(article.id),
    indexedTopics(),
    allCategories(),
  ]);
  // Most Read never lists the story being read, or one already shown under "More from".
  const popular = unseen(mostReadNow, new Set([article.id, ...related.map((s) => s.id)]), 5);
  const indexedSet = new Set(indexed.map(([s]) => s));
  const sectionSlugs = new Set(cats.map((c) => c.slug));
  const publicAuthor = hasPublicAuthorProfile(author);
  const lastUpdate = updates.reduce<Date | null>((d, u) => (!d || u.createdAt > d ? u.createdAt : d), null);
  const updatedAt = lastUpdate && lastUpdate > article.updatedAt ? lastUpdate : article.updatedAt;
  const updated = article.publishedAt && updatedAt.getTime() - article.publishedAt.getTime() > 10 * 60e3;
  const tags = storyTags(article.tags);
  // Only topics with a page to open are shown. The rest still go to search engines as keywords.
  const topics = tags.flatMap((t) => {
    const s = tagSlug(t);
    const href = sectionSlugs.has(s) ? `/${s}` : indexedSet.has(s) ? tagHref(t) : null;
    return href ? [{ name: tagName(t), href }] : [];
  });
  const latestUpdates = [...updates].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(0, 3);
  const words = markdownWordCount(article.body);
  const liveEnded = article.kind === "live" && Date.now() - updatedAt.getTime() > 3 * 864e5;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": article.kind === "live" ? "LiveBlogPosting" : article.kind === "opinion" ? "OpinionNewsArticle" : article.kind === "analysis" ? "AnalysisNewsArticle" : "NewsArticle",
    headline: article.title,
    description: storyDescription(article.summary, article.body, false),
    image: article.heroImage
      ? [{ "@type": "ImageObject", url: absoluteUrl(article.heroImage), caption: article.heroCaption || undefined, creditText: article.heroCredit || undefined }]
      : [absoluteUrl(SHARE_IMAGE.url)],
    datePublished: article.publishedAt?.toISOString(),
    dateModified: updatedAt.toISOString(),
    author: [authorLd(author)],
    publisher: publisherLd(),
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    url,
    articleSection: category?.name,
    keywords: tags.length ? tags.join(", ") : undefined,
    wordCount: words || undefined,
    speakable: {
      "@type": "SpeakableSpecification",
      cssSelector: article.summary ? ["#story h1", "#story .story-standfirst"] : ["#story h1"],
    },
    ...(corrections.length > 0 && {
      correction: corrections.map((c) => ({
        "@type": "CorrectionComment",
        text: c.body,
        datePublished: c.createdAt.toISOString(),
      })),
    }),
    inLanguage: "en",
    isAccessibleForFree: true,
    ...(article.kind === "live" && {
      coverageStartTime: article.publishedAt?.toISOString(),
      ...(liveEnded && { coverageEndTime: updatedAt.toISOString() }),
      // Only the updates printed on this page. The rest live on the timeline.
      ...(latestUpdates.length > 0 && {
        liveBlogUpdate: latestUpdates.flatMap((u) =>
          u.createdAt
            ? [{
                "@type": "BlogPosting",
                headline: u.title || excerpt(u.body, 110),
                articleBody: excerpt(u.body, 500),
                datePublished: u.createdAt.toISOString(),
                url: siteUrl(`/live/${article.slug}#update-${u.id}`),
              }]
            : [],
        ),
      }),
    }),
  };

  return (
    <>
      <ReadingProgress targetId="story" />
      <ViewBeacon articleId={article.id} />
      <article id="story" className="mx-auto max-w-[1280px] px-4 pb-16 pt-[18px] md:px-6 md:pb-[72px] md:pt-9">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(jsonLd) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(crumbsLd) }} />
        {/* Headline, picture, text and "More from" share one left edge: 680px of text, a 56px gap and a 320px rail. */}
        <div className="mx-auto max-w-[1056px]">
        <header className="max-w-[780px]">
          <div className="mb-2.5 flex flex-wrap items-center gap-2 text-xs font-bold md:mb-3.5 md:gap-2.5 md:text-[13px]">
            {article.kind === "live" && <LiveBadge />}
            {article.isBreaking && article.kind !== "live" && (
              <span className="bg-brand px-[9px] py-1 text-[11px] font-extrabold tracking-[0.08em] text-white">BREAKING</span>
            )}
            <Breadcrumbs
              items={[
                { label: SITE_NAME, href: "/" },
                ...(category ? [{ label: category.name, href: `/${category.slug}` }] : []),
              ]}
            />
            {article.kind !== "news" && article.kind !== "live" && (
              <>
                <span aria-hidden className="text-[#9ca3af]">/</span>
                <span className="uppercase tracking-[0.05em] text-brand">{KIND_LABEL[article.kind]}</span>
              </>
            )}
          </div>
          <h1 className="headline text-[30px] leading-[1.12] tracking-[-0.01em] md:text-[48px] md:leading-[1.07] md:tracking-[-0.015em]">{smartQuotes(article.title)}</h1>
          {article.summary && <p className="story-standfirst mt-3 text-lg leading-normal text-ink-2 md:mt-[18px] md:text-xl">{smartQuotes(article.summary)}</p>}

          <div className="mt-4 md:mt-6 md:flex md:flex-wrap md:items-center md:gap-x-5 md:gap-y-3.5 md:border-y md:border-line md:py-4">
            <div className="flex items-center gap-2.5 md:flex-[1_1_260px] md:gap-3">
              {publicAuthor && <Avatar name={author.name} url={author.avatarUrl} size={44} />}
              <div className="text-[13px] leading-[1.4] md:text-sm md:leading-[1.45]">
                <p>
                  By{" "}
                  {publicAuthor ? (
                    <Link href={`/author/${author.slug}`} className="inline-flex min-h-6 items-center font-extrabold text-ink hover:underline">
                      {author.name}
                    </Link>
                  ) : (
                    <span className="font-extrabold text-ink">{bylineName(author.name)}</span>
                  )}
                  {publicAuthor && author.title && <span className="hidden md:inline">, {author.title}</span>}
                </p>
                <p className="text-muted">
                  <time dateTime={article.publishedAt?.toISOString()}>{formatDateTime(article.publishedAt)}</time>
                  {updated && (
                    <>
                      {" · "}Updated <time dateTime={updatedAt.toISOString()}>{timeAgo(updatedAt)}</time>
                    </>
                  )}
                  <span> · {readingTime(article.body)} min read</span>
                </p>
              </div>
            </div>
            <div className="mt-3.5 flex items-center justify-between gap-2 border-y border-line py-1 md:mt-0 md:justify-start md:gap-3 md:border-0 md:py-0">
              <ShareButtons url={url} title={article.title} className="-ml-2.5 md:mx-0" />
              <SaveArticleButton
                id={article.id}
                title={article.title}
                href={`/${canonicalSection}/${article.slug}`}
                className="flex-none md:border-l md:border-line md:pl-3.5"
                compact
              />
            </div>
          </div>
        </header>

        {article.heroImage && (
          <figure className="-mx-4 mt-4 md:mx-0 md:mt-[30px]">
            <span className="relative block aspect-video w-full bg-mist">
              <Image
                src={article.heroImage}
                alt={article.heroAlt || article.heroCaption || article.title}
                fill
                priority
                fetchPriority="high"
                sizes="(min-width: 1104px) 1056px, 100vw"
                unoptimized={!canOptimize(article.heroImage)}
                className="object-cover"
              />
            </span>
            {(article.heroCaption || article.heroCredit) && (
              <figcaption className="px-4 pt-2 text-xs leading-[1.45] text-muted md:mt-2.5 md:px-0 md:pt-0 md:text-[13px]">
                {article.heroCaption && smartQuotes(article.heroCaption)}
                {article.heroCaption && article.heroCredit && <span aria-hidden className="mx-1.5 text-[#9ca3af]">·</span>}
                {article.heroCredit && <span className="font-medium text-[#6b7280]">{article.heroCredit}</span>}
              </figcaption>
            )}
          </figure>
        )}

        <div className="mt-5 flex flex-col gap-14 md:mt-10 lg:flex-row lg:justify-between">
          <div className="min-w-0 lg:max-w-[680px] lg:flex-[999_1_560px]">
            {latestUpdates.length > 0 && (
              <section aria-labelledby="latest-updates" className="mb-5 border border-line p-3.5 md:mb-8 md:px-5 md:py-[18px]">
                <div className="mb-1.5 flex items-center justify-between md:mb-3">
                  <h2 id="latest-updates" className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.08em] text-brand md:text-xs">
                    <span aria-hidden className="live-dot h-[7px] w-[7px] rounded-full bg-brand" />
                    Latest updates
                  </h2>
                  <Link href={`/live/${article.slug}`} className="hidden text-[13px] font-bold text-ink hover:underline md:inline">
                    All updates
                  </Link>
                </div>
                <ol>
                  {latestUpdates.map((u) => (
                    <li key={u.id} className="border-t border-[#f0f1f3]">
                      <Link href={`/live/${article.slug}#update-${u.id}`} className="flex gap-3 py-2 hover:underline md:gap-3.5 md:py-[9px]">
                        <time dateTime={u.createdAt.toISOString()} className="w-[58px] flex-none text-xs font-extrabold text-ink md:w-16 md:text-[13px] md:font-bold">
                          {formatTime(u.createdAt)}
                        </time>
                        <span className="text-sm leading-[1.45] text-ink md:text-[15px]">{smartQuotes(u.title || u.body)}</span>
                      </Link>
                    </li>
                  ))}
                </ol>
                <Link href={`/live/${article.slug}`} className="flex min-h-11 items-center border-t border-[#f0f1f3] text-sm font-bold md:hidden">
                  See all updates
                </Link>
              </section>
            )}

            <div className="article-body" dangerouslySetInnerHTML={{ __html: renderMarkdownWithBreaks(article.body, inlineAdHtml()) }} />

            <CorrectionHistory articleId={article.id} />
            <FollowCard list={storyFollowList(article.id)} title="Follow this story" description="Get a weekday email when this story changes or new live updates are posted. Confirm your email to start; unsubscribe at any time." />

            {topics.length > 0 && (
              <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-1" aria-label="Topics">
                {topics.map((t) => (
                  <li key={t.href}>
                    <Link href={t.href} className="inline-flex py-1 text-[13px] font-bold text-ink underline decoration-line-2 underline-offset-4 hover:decoration-ink">
                      {t.name}
                    </Link>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-6 flex items-center justify-between gap-4 border-t border-line pt-2">
              <p className="text-sm font-extrabold text-ink">Share this story</p>
              <ShareButtons url={url} title={article.title} />
            </div>

            {publicAuthor && (
              <div className="mt-2 flex items-start gap-4 border-t border-line pt-5">
                <Avatar name={author.name} url={author.avatarUrl} size={52} />
                <div className="text-[15px] leading-normal">
                  <p className="font-extrabold text-ink">{author.name}</p>
                  <p className="text-muted">{smartQuotes(author.bio ?? `${author.name} reports for ${SITE_NAME}.`)}</p>
                  <Link href={`/author/${author.slug}`} className="mt-1 inline-flex min-h-6 items-center text-sm font-bold text-ink underline underline-offset-4 hover:text-teal">
                    More from {author.name.split(" ")[0]}
                  </Link>
                </div>
              </div>
            )}

            <SupportCard className="mt-8" />
          </div>

          <aside className="min-w-0 lg:max-w-[320px] lg:flex-[1_1_280px]">
            <div className="flex flex-col gap-7 lg:sticky lg:top-6">
              <div>
                <SectionTitle>Most Read</SectionTitle>
                <NumberedList stories={popular} numberSize="lg" />
              </div>
              <AdSlot placement="sidebar" />
              {emailIsLive() && <NewsletterCard text="Five stories before 8 a.m., every weekday." />}
            </div>
          </aside>
        </div>

        {related.length > 0 && (
          <section className="mt-16" aria-labelledby="more-from">
            <SectionTitle id="more-from" className="sm:mb-5">
              More from {category?.name ?? SITE_NAME}
            </SectionTitle>
            <div className="grid sm:grid-cols-2 sm:gap-7 lg:grid-cols-4">
              {related.map((s) => (
                <CardStory key={s.id} story={s} rowOnPhone />
              ))}
            </div>
          </section>
        )}
        </div>
      </article>
    </>
  );
}
