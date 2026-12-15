"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useTransition } from "react";
import { useCart } from "./CartProvider";
import {
  bottleCount,
  deliveryCents,
  discounts,
  only,
  resolveLines,
  subtotalCents,
  zones,
  type Zone,
} from "@/lib/cart";
import { ClosedNote } from "@/components/site/Closed";
import { closed } from "@/lib/closure";
import { promo, promoActive } from "@/lib/promo";
import { money } from "@/lib/format";
import { site } from "@/lib/site";
import type { Fulfilment, RetailOrder } from "@/lib/order";
import { submitOrder, type SubmitResult } from "@/app/actions";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Field, TextArea } from "@/components/ui/Field";
import { Handoff } from "@/components/forms/Handoff";

const empty: RetailOrder = {
  name: "",
  phone: "",
  email: "",
  method: "delivery",
  // New Jersey by default: it is where the kitchen is and where most orders
  // go. The customer can change it, and the picker shows all three prices.
  zone: "NJ",
  address: "",
  when: "",
  notes: "",
};

export function CartClient() {
  const { lines, setQty, remove, clear, ready } = useCart();
  const [order, setOrder] = useState<RetailOrder>(empty);
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [pending, startTransition] = useTransition();

  const resolved = resolveLines(lines);
  const subtotal = subtotalCents(resolved);
  // Shown so the customer can see the offer land before they commit. The
  // server works it out again on submit; these numbers are never trusted.
  const discount = discounts(resolved);
  const delivery = deliveryCents(order.method, order.zone);
  // `null` is "not known yet", not "nothing to pay" — the row and the total
  // both have to say so rather than quietly adding zero.
  const total = subtotal - discount.total + (delivery ?? 0);
  const bottlesToFree =
    promo.bottlesPerFree - (bottleCount(resolved) % promo.bottlesPerFree);
  // Pans are cooked on the day, so an order carrying one needs a word about
  // timing that a crate of bottles does not.
  const hasPans = only(resolved, "meal").length > 0;

  const set = <K extends keyof RetailOrder>(key: K, value: RetailOrder[K]) =>
    setOrder((o) => ({ ...o, [key]: value }));

  if (result?.ok) {
    return (
      <div className="mx-auto max-w-2xl">
        <Handoff
          reference={result.ref}
          whatsapp={result.whatsapp}
          mailto={result.mailto}
          heading="Order received."
          body={`We have your order and will confirm it by message shortly. Send it over on WhatsApp to get the fastest reply — nothing is charged until we confirm.`}
        />
        <div className="mt-8 text-center">
          <ButtonLink
            href="/shop"
            variant="outline"
            onClick={() => setResult(null)}
          >
            Start another order
          </ButtonLink>
        </div>
      </div>
    );
  }

  if (!ready) {
    return <p className="py-20 text-center text-bark-faint">Loading your cart…</p>;
  }

  if (resolved.length === 0) {
    // Empty and shut. Three buttons inviting someone to fill it would be the
    // wrong answer to a cart they cannot submit.
    if (closed()) {
      return (
        <div className="mx-auto max-w-2xl py-10">
          <ClosedNote detail />
          <div className="mt-8 text-center">
            <ButtonLink href="/shop" variant="outline">
              See the fridge
            </ButtonLink>
          </div>
        </div>
      );
    }

    return (
      <div className="py-16 text-center">
        <h2 className="font-display text-3xl font-semibold">Your cart is empty.</h2>
        <p className="mt-3 text-bark-soft">Ten blends and a kitchen full of pans.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <ButtonLink href="/shop">Shop the drinks</ButtonLink>
          <ButtonLink href="/kpataashie" variant="outline">
            Order a pan
          </ButtonLink>
          <ButtonLink href="/events" variant="outline">
            Ordering for an event?
          </ButtonLink>
        </div>
      </div>
    );
  }

  /* The basket itself, lifted out of the return: the shut layout shows the
     same lines beside a notice instead of beside the form, and a cart is not
     a thing to have two copies of in one file. */
  const basket = (
    <div>
      <ul className="divide-y divide-bark/10 border-y border-bark/10">
        {resolved.map((l) => (
          <li key={`${l.slug}:${l.sizeId}`} className="flex gap-4 py-5">
            {/* A pan is sold off a typographic menu and has no photograph,
                so its tile carries the size instead — which is the thing
                worth checking twice on a food order anyway. */}
            <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-shell">
              {l.image ? (
                <Image
                  src={l.image}
                  alt=""
                  fill
                  sizes="80px"
                  className="object-cover"
                />
              ) : (
                <span className="px-1 text-center text-xs font-semibold uppercase leading-tight tracking-[0.12em] text-bark-faint">
                  {l.volume}
                </span>
              )}
            </div>

            <div className="flex flex-1 flex-col gap-2">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg font-semibold leading-tight">
                    {l.category === "drink" ? (
                      <Link href={`/shop/${l.slug}`} className="hover:text-clay">
                        {l.name}
                      </Link>
                    ) : (
                      l.name
                    )}
                  </h3>
                  <p className="text-sm text-bark-faint">
                    {l.volume} · {money(l.unitCents)} each
                  </p>
                </div>
                <span className="font-semibold">{money(l.lineCents)}</span>
              </div>

              <div className="flex items-center gap-4">
                <div className="flex items-center rounded-full border border-bark/20">
                  <button
                    type="button"
                    onClick={() => setQty(l.slug, l.sizeId, l.qty - 1)}
                    className="inline-flex h-10 w-10 items-center justify-center leading-none"
                    aria-label={`Fewer ${l.name}`}
                  >
                    −
                  </button>
                  <span className="min-w-6 text-center text-sm font-semibold">
                    {l.qty}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQty(l.slug, l.sizeId, l.qty + 1)}
                    className="inline-flex h-10 w-10 items-center justify-center leading-none"
                    aria-label={`More ${l.name}`}
                  >
                    +
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => remove(l.slug, l.sizeId)}
                  className="text-sm text-bark-faint underline underline-offset-4 hover:text-clay"
                >
                  Remove
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-6 flex items-center justify-between">
        <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm font-semibold text-bark-soft">
          <Link href="/shop" className="underline underline-offset-4">
            ← Keep shopping
          </Link>
          <Link href="/kpataashie" className="underline underline-offset-4">
            {closed() ? "See the kitchen" : "Add a pan"}
          </Link>
        </div>
        {promoActive() && bottlesToFree < promo.bottlesPerFree && (
          <p className="text-sm font-semibold text-clay">
            {bottlesToFree === 1
              ? "Add one more bottle for free."
              : `Add ${bottlesToFree} more bottles and one is free.`}
          </p>
        )}
      </div>
    </div>
  );

  // Shut. The lines stay rather than being cleared — a basket filled before
  // the break is the customer's, and emptying it for them would lose what
  // they picked — but there is nowhere to send it.
  if (closed()) {
    return (
      <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:items-start">
        {basket}
        <ClosedNote detail />
      </div>
    );
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:items-start">
      {basket}

      {/* Details + submit */}
      <form
        className="rounded-card border border-bark/10 bg-shell p-6 sm:p-8"
        onSubmit={(e) => {
          e.preventDefault();
          startTransition(async () => {
            const res = await submitOrder(order, lines);
            setResult(res);
            // The order is recorded server-side at this point, so holding the
            // cart would only risk an accidental duplicate.
            if (res.ok) clear();
          });
        }}
      >
        <h2 className="font-display text-2xl font-semibold">Where is it going?</h2>

        <fieldset className="mt-5">
          <legend className="sr-only">Delivery or pickup</legend>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ["delivery", "Deliver to me"],
                ["pickup", "I'll pick it up"],
              ] as [Fulfilment, string][]
            ).map(([value, label]) => (
              <label
                key={value}
                className={`cursor-pointer rounded-xl border px-4 py-3 text-center text-sm font-semibold transition-colors ${
                  order.method === value
                    ? "border-bark bg-bark text-cream"
                    : "border-bark/20 bg-cream hover:border-bark/40"
                }`}
              >
                <input
                  type="radio"
                  name="method"
                  value={value}
                  checked={order.method === value}
                  onChange={() => set("method", value)}
                  className="sr-only"
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>

        {order.method === "delivery" && (
          <fieldset className="mt-4">
            <legend className="text-xs font-semibold uppercase tracking-[0.16em] text-bark-faint">
              Where to
            </legend>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {zones.map((z) => {
                const active = order.zone === z.id;
                return (
                  <label
                    key={z.id}
                    className={`cursor-pointer rounded-xl border px-3 py-3 text-center text-sm font-semibold transition-colors ${
                      active
                        ? "border-bark bg-bark text-cream"
                        : "border-bark/20 bg-cream hover:border-bark/40"
                    }`}
                  >
                    <input
                      type="radio"
                      name="zone"
                      value={z.id}
                      checked={active}
                      onChange={() => set("zone", z.id as Zone)}
                      className="sr-only"
                    />
                    {z.label}
                    <span
                      className={`mt-0.5 block text-xs font-normal ${
                        active ? "text-cream/70" : "text-bark-faint"
                      }`}
                    >
                      {z.feeCents === null ? "priced by hand" : money(z.feeCents)}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        )}

        <div className="mt-5 space-y-4">
          <Field
            label="Name"
            required
            value={order.name}
            onChange={(e) => set("name", e.target.value)}
            autoComplete="name"
          />
          <Field
            label="Phone"
            required
            type="tel"
            value={order.phone}
            onChange={(e) => set("phone", e.target.value)}
            autoComplete="tel"
            hint="so we can confirm"
          />
          <Field
            label="Email"
            type="email"
            value={order.email}
            onChange={(e) => set("email", e.target.value)}
            autoComplete="email"
          />
          {order.method === "delivery" ? (
            <Field
              label="Delivery address"
              required
              value={order.address}
              onChange={(e) => set("address", e.target.value)}
              autoComplete="street-address"
              placeholder="Street, apt, town"
            />
          ) : (
            <p className="rounded-xl bg-cream px-4 py-3 text-sm text-bark-soft">
              Pick up from {site.city} — we will send the exact address when we
              confirm. {site.hours}.
            </p>
          )}
          <Field
            label="When would you like it?"
            value={order.when}
            onChange={(e) => set("when", e.target.value)}
            placeholder="Today after 4pm, Saturday morning…"
          />
          <TextArea
            label="Anything else"
            rows={3}
            value={order.notes}
            onChange={(e) => set("notes", e.target.value)}
            placeholder={
              hasPans
                ? "Swap the protein, no egg, leave it at the door…"
                : "Less sweet, no ginger, leave it at the door…"
            }
          />
        </div>

        <dl className="mt-7 space-y-2 border-t border-bark/15 pt-5 text-sm">
          <div className="flex justify-between">
            <dt className="text-bark-soft">Subtotal</dt>
            <dd className="font-semibold">{money(subtotal)}</dd>
          </div>
          {discount.meals > 0 && (
            <div className="flex justify-between text-clay">
              <dt>
                {promo.eyebrow} — {promo.mealDiscountPercent}% off food
              </dt>
              <dd className="font-semibold">−{money(discount.meals)}</dd>
            </div>
          )}
          {discount.bottles > 0 && (
            <div className="flex justify-between text-clay">
              <dt>{promo.eyebrow} — 4th bottle free</dt>
              <dd className="font-semibold">−{money(discount.bottles)}</dd>
            </div>
          )}
          <div className="flex justify-between">
            <dt className="text-bark-soft">
              {order.method === "delivery" ? "Delivery" : "Pickup"}
            </dt>
            <dd className="font-semibold">
              {order.method === "pickup"
                ? "Free"
                : delivery === null
                  ? "To be confirmed"
                  : money(delivery)}
            </dd>
          </div>
          <div className="flex justify-between border-t border-bark/15 pt-2 font-display text-xl font-semibold">
            <dt>{delivery === null ? "Total so far" : "Total"}</dt>
            <dd>{money(total)}</dd>
          </div>
          {delivery === null && (
            <p className="pt-1 text-sm text-bark-soft">
              Delivery outside New Jersey and New York is priced by hand — Chef
              Jay confirms it with you before your order goes out.
            </p>
          )}
          {hasPans && (
            <p className="pt-1 text-sm text-bark-soft">
              Pans are cooked to order. Say when you need it and we confirm the
              time with you.
            </p>
          )}
        </dl>

        {result && !result.ok && (
          <p className="mt-4 rounded-xl bg-clay/10 px-4 py-3 text-sm text-clay" role="alert">
            {result.error}
          </p>
        )}

        <Button type="submit" size="lg" className="mt-6 w-full" disabled={pending}>
          {pending ? "Sending…" : "Place order"}
        </Button>
        <p className="mt-3 text-center text-xs text-bark-faint">
          No payment now. We confirm by message, then take payment on delivery.
        </p>
      </form>
    </div>
  );
}
