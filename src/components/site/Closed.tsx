import { Band, Container } from "@/components/ui/Section";
import { closure } from "@/lib/closure";
import { site } from "@/lib/site";

/**
 * The holiday closure, said at three volumes.
 *
 * All three are server-rendered from the constant in `src/lib/closure.ts`, so
 * the notice is in the HTML the moment the page arrives — unlike the offer
 * banner, which has to wait for the client to check a date. Nothing here is
 * gated or animated: a closed sign that slides in is a closed sign someone
 * scrolls past.
 */

/** Instagram and TikTok, spelled out. The footer's `Social` draws them as
 *  two icons, which is right in a footer and too quiet in a notice that is
 *  asking to be followed. */
const profiles = [
  { name: "Instagram", href: site.socials.instagram },
  { name: "TikTok", href: site.socials.tiktok },
];

/**
 * The bar above the header, in the slot the offer marquee used to hold.
 *
 * Still rather than scrolling, and set at a size nobody scrolls past: the
 * marquee was selling something and had to be caught mid-glance, where this
 * is the one fact a customer has to leave with. The headline carries it at
 * display size, the line under it says what to do instead, and the handle in
 * that line is the link — Instagram is where the reopening date goes up, so
 * the bar points at the profile rather than at a page of ours.
 */
export function ClosedBar() {
  return (
    <div className="bg-clay text-cream">
      <Container>
        <div className="py-4 text-center sm:py-5">
          <p className="font-display text-xl font-semibold leading-tight sm:text-2xl">
            {closure.eyebrow}
          </p>
          <p className="mt-1 text-sm sm:text-base">
            {closure.bar} Follow{" "}
            <a
              href={site.socials.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold underline underline-offset-4 hover:text-cream/80"
            >
              {site.socials.handle}
            </a>{" "}
            on Instagram for updates.
          </p>
        </div>
      </Container>
    </div>
  );
}

/**
 * The home page band, between the hero and the two order paths — where the
 * offer sat, which is the first thing after the headline.
 */
export function ClosedBand() {
  return (
    <Band tone="sand">
      <Container>
        <div className="rounded-card bg-cream p-7 sm:p-14">
          {/* No eyebrow above it. The label and the heading would be the same
              four words, and a notice that says the same thing twice before
              it says anything useful gets skipped. */}
          <h2 className="max-w-2xl font-display text-4xl font-semibold leading-[0.95] text-clay sm:text-5xl">
            {closure.heading}
          </h2>
          <p className="prose-measure mt-5 text-lg leading-relaxed text-bark-soft">
            {closure.body}
          </p>
          <p className="prose-measure mt-3 text-lg leading-relaxed text-bark-soft">
            {closure.follow} {closure.checkBack}
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            {profiles.map((p) => (
              <a
                key={p.name}
                href={p.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center rounded-full bg-bark px-6 text-base font-semibold text-cream transition-colors hover:bg-bark-soft"
              >
                {p.name}
              </a>
            ))}
          </div>
        </div>
      </Container>
    </Band>
  );
}

/**
 * The inline notice, where an order button or a form used to be.
 *
 * `detail` adds the line about following, for the places someone lands with
 * the intention of ordering — the cart, the event form, the subscription
 * picker. On a price list the short line is enough: the bar at the top of the
 * page has already said it, and repeating the whole notice under every
 * section turns a closed sign into wallpaper.
 */
export function ClosedNote({
  detail = false,
  className = "",
}: {
  detail?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`rounded-card border border-bark/15 bg-shell px-6 py-5 ${className}`}
      role="status"
    >
      <p className="font-display text-xl font-semibold">{closure.heading}</p>
      <p className="mt-1.5 text-base text-bark-soft">
        {detail ? closure.body : closure.short}
      </p>
      {detail && (
        <p className="mt-3 text-base text-bark-soft">
          {closure.follow}{" "}
          {profiles.map((p, i) => (
            <span key={p.name}>
              {i > 0 && " · "}
              <a
                href={p.href}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-clay underline underline-offset-4"
              >
                {p.name}
              </a>
            </span>
          ))}
        </p>
      )}
    </div>
  );
}
