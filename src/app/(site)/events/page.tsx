import type { Metadata } from "next";
import Image from "next/image";
import { Container, SectionHead } from "@/components/ui/Section";
import { ButtonLink } from "@/components/ui/Button";
import { EventsPlanner } from "@/components/forms/EventsPlanner";
import { closed } from "@/lib/closure";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Events & Bulk",
  description:
    "Drink dispensers, bottle drops and attended stations for parties, weddings, offices and community events.",
};

/**
 * Logistics, not marketing. No photograph can answer these, and people will not
 * spend on an event without them — so they stay, compressed into specs rather
 * than paragraphs.
 */
const facts: [string, string][] = [
  ["Lead time", `${site.eventLeadTimeDays} days. Ask anyway if it's sooner.`],
  ["How much", "Two 12 oz servings per guest, per two hours."],
  ["Alcohol", "None served. Coconut rum works as a base."],
  [
    "Allergies",
    "Non-dairy products used. Please state any allergies when placing your order.",
  ],
  ["Delivery", `${site.serviceArea}. Further out for a travel fee.`],
  ["Changes", "Free up to 48 hours before."],
];

export default function EventsPage() {
  return (
    <>
      <section className="relative flex min-h-[62vh] items-end overflow-hidden">
        {/* Backdrop in its own positioned wrapper: painting follows DOM

            order, so no negative z-index can drop it behind the body. */}

        <div className="absolute inset-0">

          <Image
            src="/images/event-table.jpg"
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-bark/90 via-bark/60 to-bark/35 sm:from-bark/85 sm:via-bark/40 sm:to-bark/10" />

        </div>

        <Container className="relative pb-14 text-cream">
          <h1 className="max-w-2xl font-display text-4xl font-semibold leading-[1.02] sm:text-5xl sm:leading-[0.98] md:text-6xl">
            You handle the guests.
            <br />
            We handle the pour.
          </h1>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="#quote" variant="light" size="lg">
              {closed() ? "See the packages" : "Get a quote"}
            </ButtonLink>
            <a
              href={`tel:${site.phone.replace(/[^\d+]/g, "")}`}
              className="inline-flex min-h-12 items-center rounded-full border border-cream/40 px-6 py-4 font-semibold hover:bg-cream/10 sm:px-8"
            >
              {site.phone}
            </a>
          </div>
        </Container>
      </section>

      <section className="py-20 sm:py-28">
        <Container>
          <SectionHead eyebrow="Packages" title="Pick a starting point." />
          <div className="mt-10">
            <EventsPlanner />
          </div>
        </Container>
      </section>

      <section className="border-t border-bark/10 bg-shell py-20 sm:py-28">
        <Container>
          <SectionHead eyebrow="Before you book" title="Good to know" />
          <dl className="mt-8 grid gap-x-12 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
            {facts.map(([term, detail]) => (
              <div key={term} className="border-t border-bark/15 pt-3">
                <dt className="text-xs font-semibold uppercase tracking-[0.16em] text-bark-faint">
                  {term}
                </dt>
                <dd className="mt-1.5 text-bark-soft">{detail}</dd>
              </div>
            ))}
          </dl>
        </Container>
      </section>
    </>
  );
}
