import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { NewsletterCard } from "@/components/NewsletterForm";
import { WhatsAppJoin } from "@/components/WhatsAppJoin";
import { STANDING_LISTS, sectionDescription } from "@/lib/newsletters";
import { navCategories } from "@/lib/queries";
import { ldJson, NOT_FOUND_METADATA, pageMeta, webPageLd } from "@/lib/seo";
import { SITE_NAME } from "@/lib/site";
import { emailIsLive } from "@/lib/email";
import { siteUrl } from "@/lib/utils";

const DESCRIPTION = `Sign up for The Morning Focus, breaking-news alerts and section newsletters from ${SITE_NAME}.`;

export async function generateMetadata(): Promise<Metadata> {
  if (!emailIsLive()) return NOT_FOUND_METADATA;
  return pageMeta({
    title: "Newsletters",
    description: DESCRIPTION,
    path: "/newsletters",
    noNewsIndex: true,
  });
}

export default async function NewslettersPage() {
  if (!emailIsLive()) notFound();
  const cats = await navCategories();
  const ld = webPageLd({ name: "Newsletters", url: siteUrl("/newsletters"), description: DESCRIPTION });
  return (
    <div className="mx-auto max-w-[1080px] px-4 pb-16 pt-8 md:px-6 md:pt-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(ld) }} />
      <Breadcrumbs items={[{ label: SITE_NAME, href: "/" }, { label: "Newsletters" }]} className="mb-3" />
      <h1 className="headline border-b-[3px] border-ink pb-[18px] text-[32px] leading-[1.1] md:text-[44px]">Newsletters</h1>
      <p className="mt-4 max-w-[640px] text-[17px] leading-normal text-ink-2">
        Our journalism in your inbox. You can unsubscribe from any email with one tap.
      </p>
      <WhatsAppJoin placement="newsletters" />
      <div className="mt-8 grid gap-x-10 gap-y-9 md:grid-cols-2">
        {STANDING_LISTS.map((l) => (
          <NewsletterCard key={l.list} id={l.list} label={l.name} text={l.description} list={l.list} />
        ))}
      </div>
      {cats.length > 0 && (
        <>
          <h2 className="headline mt-14 text-[26px]">From our sections</h2>
          <div className="mt-5 grid gap-x-10 gap-y-9 md:grid-cols-2 lg:grid-cols-3">
            {cats.map((c) => (
              <NewsletterCard
                key={c.id}
                id={`section-${c.slug}`}
                label={`${c.name} Focus`}
                text={sectionDescription(c.name)}
                list={`section-${c.slug}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
