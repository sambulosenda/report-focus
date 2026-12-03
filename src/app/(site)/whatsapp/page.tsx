import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { WhatsAppJoin } from "@/components/WhatsAppJoin";
import { ldJson, pageMeta, webPageLd } from "@/lib/seo";
import { SITE_NAME } from "@/lib/site";
import { siteUrl } from "@/lib/utils";
import { whatsappChannelUrl } from "@/lib/whatsapp";

const DESCRIPTION = `The morning briefing and breaking alerts from ${SITE_NAME}, on WhatsApp.`;

export async function generateMetadata(): Promise<Metadata> {
  const open = Boolean(whatsappChannelUrl());
  return pageMeta({
    title: "WhatsApp briefing",
    description: DESCRIPTION,
    path: "/whatsapp",
    noindex: !open,
    noNewsIndex: true,
  });
}

export default function WhatsAppPage() {
  const ld = webPageLd({ name: "WhatsApp briefing", url: siteUrl("/whatsapp"), description: DESCRIPTION });
  return (
    <div className="mx-auto max-w-[780px] px-4 pb-16 pt-8 md:px-6 md:pt-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(ld) }} />
      <Breadcrumbs items={[{ label: SITE_NAME, href: "/" }, { label: "WhatsApp briefing" }]} className="mb-3" />
      <h1 className="headline border-b-[3px] border-ink pb-[18px] text-[32px] leading-[1.1] md:text-[44px]">The briefing on WhatsApp</h1>
      <div className="mt-6 max-w-[640px] space-y-4 text-[17px] leading-normal text-ink-2">
        <p>Five stories each weekday morning, and a short note when news breaks.</p>
        <p>Each one is a headline, a sentence, and a link back to the story. You join the channel with one tap. There is no account to create on this site.</p>
      </div>
      <WhatsAppJoin placement="page" />
    </div>
  );
}
