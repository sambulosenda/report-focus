import Image from "next/image";
import Link from "next/link";
import { KIND_LABEL } from "@/db/schema";
import type { StoryCard } from "@/lib/queries";
import { canOptimize } from "@/lib/images";
import { bylineName, cleanLead } from "@/lib/seo";
import { smartQuotes } from "@/lib/typography";
import { cn, timeAgo } from "@/lib/utils";
import { Avatar } from "./Avatar";
import { PlayIcon } from "./icons";

export const storyHref = (s: Pick<StoryCard, "slug" | "category">) => `/${s.category?.slug ?? "news"}/${s.slug}`;

/** The red label above a headline: Live, Analysis, Opinion and so on, otherwise the section name. */
export function kickerText(story: Pick<StoryCard, "kind" | "category" | "videoDuration">) {
  const section = story.category?.name ?? "News";
  if (story.kind === "live") return `${section} · Live updates`;
  if (story.kind === "video") return story.videoDuration ? `Video · ${story.videoDuration}` : "Video";
  if (story.kind === "news") return section;
  return KIND_LABEL[story.kind];
}

/** On a section's own page, pass its slug as `within`: the section name is already the page title, so only labels such as Live or Opinion show. */
export function Kicker({ story, className, dark, within }: { story: StoryCard; className?: string; dark?: boolean; within?: string }) {
  if (within && story.kind === "news" && story.category?.slug === within) return null;
  return <span className={cn("kicker block", dark && "text-on-teal-pink", className)}>{kickerText(story)}</span>;
}

const RATIO = { "16/9": "aspect-video", "3/2": "aspect-[3/2]", "4/3": "aspect-[4/3]" } as const;

/** Sizes hint for a picture in a card that is full width on phones and part of a grid on bigger screens. */
export const CARD_SIZES = "(min-width: 1280px) 400px, (min-width: 768px) 33vw, 100vw";

export function StoryImage({
  story,
  ratio = "16/9",
  className,
  priority,
  sizes = CARD_SIZES,
  fallbackAlt = false,
}: {
  story: StoryCard;
  ratio?: keyof typeof RATIO;
  className?: string;
  priority?: boolean;
  /** How wide the picture is drawn, so phones download a small copy. */
  sizes?: string;
  /** Fall back to the headline when heroAlt is empty (for standalone image links such as the homepage lead). */
  fallbackAlt?: boolean;
}) {
  // No picture means no picture: a story without art runs as text rather than behind a placeholder.
  if (!story.heroImage) return null;
  return (
    <span className={cn("relative block overflow-hidden bg-mist", RATIO[ratio], className)}>
      <Image
        src={story.heroImage}
        alt={story.heroAlt || (fallbackAlt ? story.title : "")}
        fill
        sizes={sizes}
        priority={priority}
        // priority only preloads. Without this hint the browser fetches the lead picture at the same rank as the rest.
        fetchPriority={priority ? "high" : undefined}
        unoptimized={!canOptimize(story.heroImage)}
        className="object-cover"
      />
    </span>
  );
}

/** Small play badge with the running time, laid over a video thumbnail. */
export function Duration({ story, className }: { story: StoryCard; className?: string }) {
  if (story.kind !== "video") return null;
  return (
    <span className={cn("absolute bottom-2 left-2 inline-flex items-center gap-1.5 bg-black/80 px-2 py-1 text-xs font-bold text-white md:bottom-2.5 md:left-2.5", className)}>
      <PlayIcon />
      {story.videoDuration ?? "Video"}
      <span className="sr-only"> video</span>
    </span>
  );
}

/** The ink rule over every section heading. It starts with the red bar from the logo. */
const RULE = "relative border-t-2 border-ink pt-2.5 before:absolute before:-top-[2px] before:left-0 before:h-1 before:w-10 before:bg-brand";

/** A section heading set under the site's ink and red rule. */
export function SectionTitle({ children, className, as: Tag = "h2", id, ruled = true }: { children: React.ReactNode; className?: string; as?: "h1" | "h2"; id?: string; ruled?: boolean }) {
  return (
    <Tag id={id} className={cn("block text-lg font-extrabold tracking-[-0.01em] text-ink", ruled && RULE, className)}>
      {children}
    </Tag>
  );
}

export function SectionHeader({ title, href, more = "More", className }: { title: string; href?: string; more?: string; className?: string }) {
  return (
    <div className={cn("mb-3 flex items-baseline justify-between md:mb-3.5", RULE, className)}>
      <SectionTitle ruled={false}>{title}</SectionTitle>
      {href && (
        <Link href={href} className="inline-flex min-h-11 items-center text-[13px] font-bold text-ink hover:underline md:min-h-0">
          {more}
        </Link>
      )}
    </div>
  );
}

/**
 * Responsive homepage stack story: renders once in the DOM (no duplicate <h2> or <a> links).
 * On phones it lays out as a compact thumbnail row; on tablets/desktop as a vertical stack card.
 */
export function ResponsiveStackStory({
  story,
  withDesktopImage,
  size = "md",
  hideOnMobile = false,
  inRow = false,
}: {
  story: StoryCard;
  withDesktopImage?: boolean;
  size?: "md" | "lg";
  hideOnMobile?: boolean;
  /** Side by side on tablets and desktop, so without the rule that separates stacked cards. */
  inRow?: boolean;
}) {
  return (
    <Link
      href={storyHref(story)}
      className={cn(
        "story-link group gap-3 border-t border-line py-3.5 md:flex-col md:gap-1.5 md:border-t-0",
        inRow ? "md:py-0" : "md:border-b md:first:pt-0",
        hideOnMobile ? "hidden md:flex" : "flex",
      )}
    >
      {story.heroImage && (
        <span
          className={cn(
            "relative flex-none order-last w-[104px] md:order-first md:w-full md:mb-0.5",
            !withDesktopImage && "md:hidden",
          )}
        >
          <StoryImage
            story={story}
            ratio="16/9"
            className="aspect-[4/3] md:aspect-video"
            sizes={withDesktopImage ? "(min-width: 1280px) 320px, (min-width: 768px) 33vw, 104px" : "104px"}
          />
        </span>
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-1 md:gap-1.5">
        <Kicker story={story} className="text-[11px] md:text-xs" />
        <h2 className={cn("story-title headline text-lg leading-[1.28]", size === "lg" && "md:text-[22px] md:leading-[1.2]")}>{smartQuotes(story.title)}</h2>
        <time dateTime={story.publishedAt?.toISOString()} className="text-xs text-muted">{timeAgo(story.publishedAt)}</time>
      </div>
    </Link>
  );
}

/** Headline stack item: kicker, serif headline and time. The first one can carry a picture. */
export function StackStory({ story, withImage, size = "md" }: { story: StoryCard; withImage?: boolean; size?: "md" | "lg" }) {
  return (
    <Link href={storyHref(story)} className="story-link group flex flex-col gap-1.5 border-b border-line py-3.5 first:pt-0">
      {withImage && <StoryImage story={story} className="mb-0.5" />}
      <Kicker story={story} />
      <h2 className={cn("story-title headline", size === "lg" ? "text-[22px] leading-[1.2]" : "text-lg leading-[1.28]")}>{smartQuotes(story.title)}</h2>
      <time dateTime={story.publishedAt?.toISOString()} className="text-xs text-muted">{timeAgo(story.publishedAt)}</time>
    </Link>
  );
}

/** Phone headline row: text on the left, a small picture on the right. */
export function ThumbStory({ story }: { story: StoryCard }) {
  return (
    <Link href={storyHref(story)} className="story-link group flex gap-3 border-t border-line py-3.5">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <Kicker story={story} className="text-[11px]" />
        <h2 className="story-title headline text-lg leading-[1.28]">{smartQuotes(story.title)}</h2>
        <time dateTime={story.publishedAt?.toISOString()} className="text-xs text-muted">{timeAgo(story.publishedAt)}</time>
      </div>
      {story.heroImage && (
        <span className="relative flex-none">
          <StoryImage story={story} ratio="4/3" className="w-[104px]" sizes="104px" />
        </span>
      )}
    </Link>
  );
}

/** Numbered list used for Top Stories and Most Read. */
export function NumberedList({ stories, numberSize = "md" }: { stories: StoryCard[]; numberSize?: "md" | "lg" }) {
  return (
    <ol className="mt-1">
      {stories.map((s, i) => (
        <li key={s.id} className="border-b border-line">
          <Link href={storyHref(s)} className={cn("story-link group flex gap-3", numberSize === "lg" ? "gap-3.5 py-3.5" : "py-3")}>
            <span aria-hidden className={cn("headline min-w-[18px] leading-none text-brand", numberSize === "lg" ? "text-[28px]" : "text-[22px]")}>
              {i + 1}
            </span>
            <span className="story-title headline text-base leading-[1.28]">{smartQuotes(s.title)}</span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

/** Video card for the dark Trending videos band or the light video grid. */
export function VideoCard({ story, dark = true, className }: { story: StoryCard; dark?: boolean; className?: string }) {
  return (
    <Link href={storyHref(story)} className={cn("story-link group flex flex-col gap-1.5 md:gap-2", dark ? "text-white" : "text-ink", className)}>
      <span className="relative block">
        <StoryImage story={story} sizes="(min-width: 768px) 300px, 240px" />
        <Duration story={story} />
      </span>
      <span className={cn("kicker block text-[11px] md:text-xs", dark && "text-on-teal-pink")}>{story.category?.name ?? "Video"}</span>
      <h3 className={cn("story-title font-headline text-base font-semibold leading-[1.28] md:text-lg", dark ? "text-white" : "text-ink")}>{smartQuotes(story.title)}</h3>
    </Link>
  );
}

/** Picture on top, headline under it, then a time. Used in "More from" grids. */
export function CardStory({
  story,
  ratio = "3/2",
  showKicker = false,
  rowOnPhone = false,
  headingAs: Heading = "h3",
}: {
  story: StoryCard;
  ratio?: keyof typeof RATIO;
  showKicker?: boolean;
  /** On phones, a headline with a small picture beside it instead of a full-width card. */
  rowOnPhone?: boolean;
  headingAs?: "h2" | "h3" | "span";
}) {
  return (
    <Link href={storyHref(story)} className={cn("story-link group flex gap-2.5", rowOnPhone ? "max-sm:gap-3 max-sm:border-b max-sm:border-line max-sm:py-3.5 sm:flex-col" : "flex-col")}>
      {story.heroImage && (
        <span className={cn("relative block", rowOnPhone && "max-sm:order-last max-sm:w-[104px] max-sm:flex-none")}>
          <StoryImage story={story} ratio={ratio} sizes={rowOnPhone ? "(min-width: 1024px) 243px, (min-width: 640px) 50vw, 104px" : CARD_SIZES} />
          <Duration story={story} className={rowOnPhone ? "max-sm:hidden" : undefined} />
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-2">
        {showKicker && <Kicker story={story} />}
        <Heading className={cn("story-title headline text-xl leading-[1.25]", rowOnPhone && "max-sm:text-lg")}>{smartQuotes(story.title)}</Heading>
        <time dateTime={story.publishedAt?.toISOString()} className="text-xs text-muted">{timeAgo(story.publishedAt)}</time>
      </span>
    </Link>
  );
}

/**
 * List row with kicker, headline, summary and meta on the left and a picture on the right.
 * Used for section rivers, search results and author pages.
 */
export function RiverStory({
  story,
  time,
  meta,
  title,
  imageWidth = "md:w-[180px]",
  imageFirst = false,
  headingAs: Heading = "h3",
  within,
}: {
  story: StoryCard;
  time?: string;
  meta?: React.ReactNode;
  title?: React.ReactNode;
  imageWidth?: string;
  imageFirst?: boolean;
  headingAs?: "h2" | "h3" | "span";
  within?: string;
}) {
  const summary = story.summary ? cleanLead(story.summary) : "";
  return (
    <Link href={storyHref(story)} className="story-link group flex items-start gap-4 py-[18px] md:gap-5">
      {time && <span className="hidden w-[92px] flex-none pt-1 text-[13px] font-bold text-muted tabular md:block">{time}</span>}
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <Kicker story={story} within={within} />
        <Heading className="story-title headline text-lg leading-[1.25] md:text-[22px] md:leading-[1.22]">{title ?? smartQuotes(story.title)}</Heading>
        {summary && <span className="hidden line-clamp-2 text-[15px] leading-normal text-ink-2 sm:block">{smartQuotes(summary)}</span>}
        {(meta || time) && <span className="text-[13px] text-muted">{meta ?? <span className="md:hidden">{time}</span>}</span>}
      </div>
      {story.heroImage && (
        <span className={cn("relative w-[104px] flex-none sm:w-[140px]", imageWidth, imageFirst && "sm:order-first")}>
          <StoryImage story={story} ratio="3/2" sizes="(min-width: 768px) 180px, (min-width: 640px) 140px, 104px" />
          <span className="hidden sm:block">
            <Duration story={story} />
          </span>
        </span>
      )}
    </Link>
  );
}

/** Opinion leads with the writer: portrait (or initials), then the headline and name. */
export function OpinionStory({ story }: { story: StoryCard }) {
  return (
    <Link href={storyHref(story)} className="story-link group flex items-start gap-3.5 border-t border-[#e4dccf] py-4 first:border-t-0 first:pt-1 md:gap-4 md:border-0 md:py-0 md:first:pt-0">
      <Avatar name={story.author.name} url={story.author.avatarUrl} size={56} />
      <div className="flex min-w-0 flex-col gap-1 md:gap-1.5">
        <span className="kicker block text-[11px] md:text-xs">{KIND_LABEL[story.kind]}</span>
        <h3 className="story-title headline text-xl leading-[1.22] md:text-[22px]">{smartQuotes(story.title)}</h3>
        <span className="text-[13px] text-muted">
          <span className="font-bold text-ink">{bylineName(story.author.name)}</span>
          {story.author.title && `, ${story.author.title}`}
          {" · "}
          <time dateTime={story.publishedAt?.toISOString()}>{timeAgo(story.publishedAt)}</time>
        </span>
      </div>
    </Link>
  );
}

/** A homepage section block: heading, a lead story with a picture, then headline links. */
export function SectionBlock({ title, href, stories, layout = "stacked" }: { title: string; href: string; stories: StoryCard[]; layout?: "stacked" | "thumb" }) {
  const [lead, ...more] = stories;
  if (!lead) return null;
  return (
    <section className="flex flex-col">
      <SectionHeader title={title} href={href} more={`More ${title}`} />
      {layout === "stacked" ? (
        <Link href={storyHref(lead)} className="story-link group flex flex-col gap-2.5 pb-3">
          <StoryImage story={lead} />
          <h3 className="story-title headline text-[22px] leading-[1.2]">{smartQuotes(lead.title)}</h3>
        </Link>
      ) : (
        <Link href={storyHref(lead)} className="story-link group flex items-start gap-3.5 pb-3">
          <StoryImage story={lead} ratio="4/3" className="w-[132px] flex-none" sizes="132px" />
          <h3 className="story-title headline text-xl leading-[1.25]">{smartQuotes(lead.title)}</h3>
        </Link>
      )}
      {more.map((s, i) => (
        <Link key={s.id} href={storyHref(s)} className={cn("story-title headline border-t border-line py-[11px] text-base leading-[1.28]", layout === "thumb" && i >= 2 && "max-md:hidden")}>
          {/* A plain headline reads as news, so anything else says what it is. */}
          {s.kind !== "news" && <span className="kicker mr-1.5 font-sans text-[11px]">{KIND_LABEL[s.kind]}</span>}
          {smartQuotes(s.title)}
        </Link>
      ))}
    </section>
  );
}
