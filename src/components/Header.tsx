import Link from "next/link";
import { currentLiveStory, allCategories, storiesOfKind } from "@/lib/queries";
import { orderSections } from "@/lib/site";
import { whatsappChannelUrl } from "@/lib/whatsapp";
import { publicElectionResults } from "@/lib/election-results";
import { ELECTION_PATH } from "@/lib/elections";
import { emailIsLive } from "@/lib/email";
import { formatLongDate } from "@/lib/utils";
import { Logo } from "./Logo";
import { MobileMenu } from "./MobileMenu";
import { SiteNav } from "./SiteNav";
import { SearchIcon, WhatsAppIcon } from "./icons";
import { storyHref } from "./Story";

export async function Header() {
  // The header also frames error and 404 pages, so a database outage leaves it with just the basics.
  // It reads no sign-in cookie, so reader pages can be cached for everyone. Staff signed in already are sent on from /login.
  const [cats, live, videos, results] = await Promise.all([
    allCategories().catch(() => []),
    currentLiveStory().catch(() => null),
    // If the lookup fails, keep the link rather than hide it until the next rebuild.
    storiesOfKind(["video"], 1).catch(() => null),
    publicElectionResults().catch(() => []),
  ]);
  const channelUrl = whatsappChannelUrl();
  const sections = orderSections(cats).map((cat) => ({ label: cat.name, href: `/${cat.slug}` }));
  const core = sections.filter((s) => ["/zimbabwe", "/south-africa", "/africa"].includes(s.href));
  // The results page joins the menu once an editor has published a result, so the link never leads to an empty page.
  const nav = [...core, ...(results.length ? [{ label: "SA Elections", href: ELECTION_PATH }] : []),
    ...(live ? [{ label: "Live", href: "/live" }] : []),
    ...sections.filter((s) => !core.includes(s)),
    ...(videos === null || videos.length ? [{ label: "Video", href: "/video" }] : [])];

  return (
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex h-14 max-w-[1280px] items-center justify-between px-1.5 md:h-auto md:flex-wrap md:gap-x-5 md:gap-y-2 md:px-6 md:pb-2 md:pt-3">
        <div className="md:flex-[1_1_180px]">
          <MobileMenu sections={nav} live={live ? { title: live.title, href: storyHref(live) } : null} channelUrl={channelUrl} newsletters={emailIsLive()} />
          <div className="hidden text-[13px] leading-snug text-muted md:block">
            <p className="font-bold text-ink">{formatLongDate(new Date())}</p>
          </div>
        </div>
        <Link href="/" aria-label="Report Focus News home" className="hover:no-underline">
          <Logo mark className="text-[21px] md:text-[clamp(30px,2.8vw,40px)]" />
        </Link>
        <div className="flex items-center justify-end gap-2.5 md:flex-[1_1_180px]">
          <Link href="/saved" className="hidden min-h-11 items-center text-sm font-bold text-teal hover:underline md:inline-flex">Saved articles</Link>
          <Link href="/search" aria-label="Search" className="inline-flex h-11 w-11 items-center justify-center text-ink hover:text-teal">
            <SearchIcon />
          </Link>
          {channelUrl && (
            <a
              href={channelUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden h-10 items-center gap-1.5 bg-teal px-4 text-sm font-bold text-white hover:bg-teal-hover hover:no-underline md:inline-flex"
            >
              <WhatsAppIcon size={15} />
              WhatsApp
            </a>
          )}
        </div>
      </div>
      <SiteNav items={nav} />
    </header>
  );
}
