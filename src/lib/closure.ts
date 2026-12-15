/**
 * Whether the business is shut, and what it says while it is.
 *
 * One flag. Everything that mentions the closure — the bar above the header,
 * the home page band, the shop and the kitchen menu, the cart, the event
 * quote form, the subscription picker and the contact page — reads from here,
 * and both server actions refuse an order while it is on. Flipping `closed`
 * to false and deploying reopens the whole site in one edit, with nothing
 * left telling a customer we are away.
 *
 * A flag rather than a date range, unlike the offer in `promo.ts`: a holiday
 * break has no published end, and inventing one would promise a date the
 * kitchen has not agreed to. The cost of a constant is that reopening takes a
 * deploy, which is the right trade — being shut is the state that must never
 * be wrong, and a build-time constant is baked into the prerendered HTML, so
 * an order button cannot flash up on a slow phone before the check catches up.
 *
 * Typed as `boolean` on purpose. Written `as const` it would narrow to the
 * literal `true` and every "when we are open" branch in the codebase would
 * read as dead code to the compiler.
 */
import { site } from "./site";

/** Shut. Set to false to reopen. */
export const closedForHolidays: boolean = true;

export function closed(): boolean {
  return closedForHolidays;
}

export const closure = {
  eyebrow: "Closed for the holidays",
  heading: "Closed for the holidays.",

  /** The whole situation, in two sentences. */
  body: "The kitchen is shut and the site is not taking orders. We have not set a date to reopen yet.",

  /** What to do in the meantime. Two sentences rather than one, because the
   *  second is dropped wherever the profiles are already on screen as links. */
  follow: `Follow ${site.socials.handle} on Instagram or TikTok — the date goes up there first.`,
  checkBack: "Or check back here.",

  /**
   * The bar above the header. Still, not scrolling: the offer marquee was
   * selling something and had to be caught, where this has to be read once.
   *
   * The sentence that follows it is written in the bar itself rather than
   * here, because the handle in it is a link to Instagram — and a string
   * with a link inside it is not a string.
   */
  bar: "Not taking orders.",

  /**
   * Inline, where an order button or form used to be. A customer who has
   * already reached a price needs to know ordering is off and that the price
   * will still be there, not to read the whole notice a second time.
   */
  short: "Closed for the holidays. Ordering reopens when we do.",

  /** Returned by both server actions. The only one of these a customer should
   *  never see — every path to it is already closed in the browser. */
  refusal:
    "We are closed for the holidays and not taking orders. Follow us for the date we reopen.",
} as const;
