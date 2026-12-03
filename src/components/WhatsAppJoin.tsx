import { whatsappChannelUrl } from "@/lib/whatsapp";
import { WhatsAppIcon } from "./icons";

const join = "font-bold text-teal hover:underline";

/** One-tap channel invite. Hidden until WHATSAPP_CHANNEL_URL is a channel link. */
export function WhatsAppJoin({ placement, standalone = false }: { placement: "home" | "newsletters" | "page"; standalone?: boolean }) {
  const url = whatsappChannelUrl();
  if (!url) {
    if (placement !== "page") return null;
    return <p className="mt-6 text-[15px] text-muted">The channel is not open yet.</p>;
  }
  if (placement === "page") {
    return (
      <div className="mt-8">
        <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex h-[46px] items-center gap-2 bg-teal px-5 text-[15px] font-bold text-white hover:bg-teal-hover hover:no-underline">
          <WhatsAppIcon size={17} />
          Join on WhatsApp
        </a>
      </div>
    );
  }
  if (placement === "home") {
    if (standalone) {
      return (
        <section aria-labelledby="whatsapp-briefing" className="border-t border-line bg-mist">
          <div className="mx-auto flex max-w-[1280px] flex-col gap-4 px-4 py-8 md:flex-row md:items-center md:justify-between md:px-6 md:py-9">
            <div className="max-w-[620px]">
              <p className="kicker">Weekday briefing</p>
              <h2 id="whatsapp-briefing" className="headline mt-1.5 text-[24px] leading-tight md:text-[28px]">
                Get Report Focus News on WhatsApp
              </h2>
              <p className="mt-1.5 text-[15px] leading-normal text-ink-2">
                Five top stories each weekday morning, plus breaking alerts. One tap to join, no account needed.
              </p>
            </div>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 flex-none items-center justify-center gap-2 self-start bg-teal px-6 text-[15px] font-bold text-white hover:bg-teal-hover hover:no-underline md:self-center"
            >
              <WhatsAppIcon size={17} />
              Join on WhatsApp
            </a>
          </div>
        </section>
      );
    }
    return (
      <p className="mx-auto flex max-w-[1280px] flex-wrap items-center gap-x-4 gap-y-2 px-4 pb-4 text-sm text-ink-2 md:px-6">
        <span>The same five stories, on WhatsApp, each weekday morning.</span>
        <a href={url} target="_blank" rel="noopener noreferrer" className={join}>
          Join on WhatsApp
        </a>
      </p>
    );
  }
  return (
    <p className="mt-4 max-w-[640px] text-[15px] leading-normal text-ink-2">
      The morning briefing and breaking alerts are also on our channel.{" "}
      <a href={url} target="_blank" rel="noopener noreferrer" className={join}>
        Join on WhatsApp
      </a>
    </p>
  );
}
