"use server";

import {
  resolveLines,
  subtotalCents,
  discounts,
  deliveryCents,
  type CartLine,
} from "@/lib/cart";
import { eventPackages } from "@/lib/catalog";
import { closed, closure } from "@/lib/closure";
import { site } from "@/lib/site";
import { saveOrder, saveQuote } from "@/lib/store";
import {
  eventMessage,
  mailtoUrl,
  orderRef,
  retailMessage,
  whatsappUrl,
  type EventQuote,
  type RetailOrder,
} from "@/lib/order";

export type SubmitResult =
  | { ok: true; ref: string; whatsapp: string; mailto: string; summary: string }
  | { ok: false; error: string };

/**
 * Emails one submission through Resend. Returns quietly on failure — a bounced
 * notification must never cost the customer their order, and the server log in
 * `record` below is still a complete record.
 *
 * Set RESEND_API_KEY to switch this on. Until it is set, nothing is sent, so
 * local development and builds behave exactly as before.
 */
async function notify(subject: string, message: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return;

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        // Resend only accepts a From on a domain you have verified with them.
        from: process.env.ORDER_EMAIL_FROM ?? `${site.name} <onboarding@resend.dev>`,
        to: [process.env.ORDER_EMAIL_TO ?? site.email],
        subject,
        text: message,
      }),
    });

    if (!response.ok) {
      console.error(`[notify] ${response.status} ${await response.text()}`);
    }
  } catch (error) {
    console.error("[notify] send failed", error);
  }
}

const subjects = {
  order: "Order",
  quote: "Event quote",
} as const;

/**
 * Orders are recorded here before the customer is handed off to WhatsApp, so
 * an abandoned handoff still leaves you a record in the server logs — and, once
 * RESEND_API_KEY is set, in your inbox too.
 *
 * This is the only place a submission is handled. Any other destination you
 * want — a webhook, a spreadsheet, a database — belongs in this one function.
 */
async function record(kind: keyof typeof subjects, ref: string, message: string) {
  console.info(`[${kind}] ${ref}\n${message}\n`);
  await notify(`${subjects[kind]} ${ref} — ${site.name}`, message);
}

export async function submitOrder(
  order: RetailOrder,
  lines: CartLine[],
): Promise<SubmitResult> {
  // While the business is shut, no order is recorded. Every button and form
  // that leads here is already gone from the pages, so nobody should reach
  // this line — which is exactly why it is here: a page cached in a browser
  // from before the closure, or anything posting at the action directly,
  // still gets turned away rather than booking work the kitchen cannot do.
  if (closed()) {
    return { ok: false, error: closure.refusal };
  }

  if (!order.name.trim() || !order.phone.trim()) {
    return { ok: false, error: "Please give us a name and a phone number." };
  }
  if (order.method === "delivery" && !order.address.trim()) {
    return { ok: false, error: "We need a delivery address to bring this to you." };
  }

  const resolved = resolveLines(lines);
  if (resolved.length === 0) {
    return { ok: false, error: "Your cart is empty." };
  }

  // Every figure is recomputed here from the catalog and the promotion's own
  // dates. The browser's arithmetic is never trusted, and that includes the
  // discount: a cart kept open past the last day of the offer loses it.
  const subtotal = subtotalCents(resolved);
  const discount = discounts(resolved);
  const delivery = deliveryCents(order.method, order.zone);
  const totals = {
    subtotal,
    discount,
    delivery,
    // With no delivery price yet, the total is what is known so far. It is
    // never treated as zero: that would quote a customer a number the
    // business cannot honour.
    total: subtotal - discount.total + (delivery ?? 0),
  };
  const ref = orderRef(Date.now());
  const message = retailMessage(ref, order, resolved, totals);

  // Recorded and stored side by side. Neither can fail the order: `record`
  // swallows a bad email, `saveOrder` swallows a bad write, and the server
  // log holds a full copy regardless.
  await Promise.all([
    record("order", ref, message),
    saveOrder(ref, order, resolved, totals),
  ]);

  return {
    ok: true,
    ref,
    summary: message,
    whatsapp: whatsappUrl(message),
    mailto: mailtoUrl(`Order ${ref}`, message),
  };
}

export async function submitQuote(quote: EventQuote): Promise<SubmitResult> {
  // Shut is shut. An event quote commits the kitchen to a date the same way
  // an order does, so it is refused on the same flag.
  if (closed()) {
    return { ok: false, error: closure.refusal };
  }

  if (!quote.name.trim() || !quote.phone.trim() || !quote.email.trim()) {
    return { ok: false, error: "Please give us a name, phone number and email." };
  }
  if (!quote.date.trim() || !quote.guests.trim()) {
    return { ok: false, error: "Please tell us the date and roughly how many guests." };
  }

  const pkg = eventPackages.find((p) => p.id === quote.packageId);
  const ref = orderRef(Date.now());
  const message = eventMessage(ref, quote, pkg?.name ?? "Not specified");

  await Promise.all([record("quote", ref, message), saveQuote(ref, quote)]);

  return {
    ok: true,
    ref,
    summary: message,
    whatsapp: whatsappUrl(message),
    mailto: mailtoUrl(`Event quote ${ref}`, message),
  };
}
