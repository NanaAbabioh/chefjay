# Chef Jay’s

Marketing and ordering site for a small-batch tropical drinks business, built to
serve two very different customers from one codebase: someone buying a single
bottle, and someone buying for two hundred guests.

Next.js 16 (App Router, Turbopack) · React 19 · TypeScript · Tailwind CSS v4.

```bash
npm run dev
```

## The two order paths

| Path | Route | How it completes |
| --- | --- | --- |
| Individual | `/shop` → `/shop/[slug]` → `/cart` | Cart, then a details form. Prices are exact. |
| Kpataashie pans | `/kpataashie` → `/cart` | The price list is the order form. Same cart, same totals, same handoff. |
| Events & bulk | `/events` | Package picker, then a quote form. No prices charged — every event is quoted by hand. |

Drinks and pans share one cart and one order. They are priced differently —
a bottle by the bottle, a pan by the half or the full — and the two running
offers come off different halves of the basket, but a customer fills one
basket and gets one total.

Both paths end the same way: a server action validates the submission, records
it, and returns a reference plus a prefilled WhatsApp and email link. **No
payment is taken online.** You confirm by message and collect payment your own
way. See "Taking payment online" below when you are ready to change that.

## Where to change things

Almost everything a non-developer needs to edit lives in two files.

### `src/lib/site.ts` — the business

Business name, tagline, phone, WhatsApp number, email, city, service area,
opening hours, socials, and the event lead time. Changing the name here changes
it everywhere, including page titles, the footer and the logo.

The WhatsApp number must be **digits only, with country code** — `15550142200`,
not `+1 (555) 014-2200`. That is what `wa.me` links need.

### `src/lib/catalog.ts` — what you sell

Products, sizes, prices and event packages.

- **Prices are in whole cents.** `750` is $7.50. This is deliberate — floating
  point money produces totals that are off by a penny, so nothing in this
  codebase ever stores a price as a decimal.
- Each product has an `image` path pointing at `public/images/<slug>.jpg`. Keep
  the filename matched to the slug and swapping in a new photograph needs no
  code change.
- `category` is `"drink" | "meal"`. Both are ordered through the same cart.
  Drinks are sold in 8 oz and 12 oz bottles off `/shop`; meals are sold by the
  half or full pan off either page, where `kpataashieGroups` arranges the same
  products into the groups the kitchen quotes in.
- **A choice that moves the price is a `Size`, not a note.** Rice is sold with
  a protein cooked into it for one combined figure — a half pan of jollof is
  $80 plain and $160 with goat — so the protein is part of the size, which is
  what the server prices and what lands on the kitchen's ticket. `ricePrices`
  is that grid; `sizeName` is how it reads back ("Full pan with goat"). A swap
  that costs nothing, like tilapia for chicken, goes in the order's notes.
- **Only price what the kitchen has priced.** A row that names two foods at
  one price ("jollof rice or fried rice") becomes two products at that price.
  A dish the kitchen has never put a number on — the peppered goat, the gɔbɛ —
  stays off the list and is quoted by message. Protein alone is in the same
  position: it has a price on rice and no price without it. Guessing is how a
  customer gets charged a figure the business never agreed to.
- `image` is optional. Drinks are photographed; a pan is sold off a
  typographic menu, and its cart line shows the pan size instead. Dropping a
  real photo in at `public/images/<slug>.jpg` turns it on with no code change.

Delivery is priced by the band the customer picks — `zones` in
`src/lib/cart.ts`. One fee per order, whatever is in the basket.

### `src/lib/closure.ts` — open or shut

One line closes the whole site:

```ts
export const closedForHolidays: boolean = true;
```

While it is `true` the bar above the header carries the closure, the home page
leads with it, every Add button and both order forms are gone, and
`submitOrder` and `submitQuote` refuse anything that reaches them anyway — a
page left open in a browser from before the break cannot slip an order
through. Prices, photographs, the menu and the event packages all stay
readable, because someone planning January still wants to see them.

Set it to `false` and deploy to reopen. Nothing else changes, and nothing is
left telling a customer you are away. The copy — the heading, the sentence
about not having a date, the line pointing at Instagram — is in the same file.

The running offer lives in `src/lib/promo.ts`: a free nth bottle and a
percentage off food. Both are worked out in `discounts()` in
`src/lib/cart.ts` and recomputed on the server in `submitOrder`, so a cart
left open past the last day of the offer loses it.

## How the code is arranged

```
db/
  001_init.sql          Tables for orders and event quotes
src/
  app/
    actions.ts          Server actions — the only place orders are handled
    layout.tsx          Document, fonts and metadata only
    globals.css         Design tokens (colors, fonts, grain)
    (site)/             The storefront, with its header, footer and cart
      shop/ events/ cart/ kpataashie/ contact/
    admin/              The dashboard, outside the storefront chrome
  components/
    cart/               Cart state (localStorage) + the checkout screen
    product/            Cards, size picker, drink illustration
    forms/              Event quote and handoff panel
    site/               Header, footer, logo
    ui/                 Button, form fields, layout container
  lib/                  site config, catalog, cart maths, message builders,
                        persistence (store.ts) and reporting (reports.ts)
```

Cart state lives in `localStorage` and holds only `{slug, sizeId, qty}` —
**prices are always re-read from the catalog**, so a price change never leaves a
stale total sitting in a customer's browser.

## Design notes

Every product and hero is a photograph rendered through `next/image`, referenced
by the catalog's `image` field. The current set is AI-generated placeholder
photography — replace a file in `public/images/` with a real shot of the same
name and nothing else needs to change.

Type is Fraunces (display) and Plus Jakarta Sans (body). The palette is cream,
terracotta, amber and deep palm green, defined once in `globals.css`.

## Receiving orders by email

Every order and event quote is written to the server log — a
record you can read in your hosting dashboard — and emailed to you through
[Resend](https://resend.com) as it arrives.

Email is off until you set a key, so nothing is sent in development:

| Variable | What it does |
| --- | --- |
| `RESEND_API_KEY` | Turns email on. Without it, submissions are logged only. |
| `ORDER_EMAIL_FROM` | Sender. Must be on a domain verified with Resend. Defaults to their test sender, which only delivers to your own Resend account address. |
| `ORDER_EMAIL_TO` | Where notifications land. Defaults to the `email` in `src/lib/site.ts`. |

Copy `.env.example` to `.env.local` for local use, and set the same variables in
your host's dashboard for production.

A send failure is logged and swallowed on purpose — a bounced notification must
never cost a customer their order. If email goes quiet, the log is still
complete. Any other destination you want (a webhook, a spreadsheet, a database)
belongs in `record()` in `src/app/actions.ts`, alongside the email call.

## The dashboard

`/admin` — orders as they arrive, what still needs doing, and what you have
taken. Protected by a single password (`ADMIN_PASSWORD`) exchanged for a signed
session cookie; set `ADMIN_SESSION_SECRET` alongside it or every login is
refused. There is no user table and no accounts to manage.

Three things worth knowing before you read the numbers:

- **Takings count completed orders only.** Nothing is charged online, so a
  submitted order is an intention, not money. Orders you have not fulfilled are
  reported separately as open, so you can see both without confusing them. An
  order becomes takings when you mark it completed.
- **Days are Elizabeth days**, not UTC — `site.timeZone`. An order taken at 8pm
  on Friday belongs in Friday.
- **Line items keep the price they were sold at.** Raising a price never
  rewrites history.

Orders move `new → confirmed → preparing → ready → completed`, or are cancelled.
Event enquiries move `new → quoted → won/lost`, and you type the figure you
quoted against each one — that is what the events page totals.

### Seeing it work before there is data

```bash
ADMIN_DEMO=1
```

Fills the dashboard with a month of invented orders and event enquiries,
so you can judge it before taking a real order. Two things keep it
honest: a banner marks every page as sample data while it is on, and it is
ignored the moment a database is connected — invented takings must never be
able to sit next to real ones. Nothing you click in this mode is saved.

### Connecting the database

Without `DATABASE_URL` the site behaves exactly as it always has: orders are
taken, logged and emailed. Nothing is stored, and the dashboard says so. To
switch storage on:

1. Create a free Postgres database — [Neon](https://neon.tech) is what this is
   built against. The easiest route is through Vercel, which provisions it and
   sets the connection string on the project for you:

   ```bash
   vercel install neon
   ```

2. Bring that connection string down to your machine:

   ```bash
   vercel env pull .env.local
   ```

   (Or paste it into `.env.local` as `DATABASE_URL` by hand. The integrations
   name this variable differently depending on the provider, so `src/lib/db.ts`
   also accepts `POSTGRES_URL` and `DATABASE_POSTGRES_URL`.)

3. Create the tables:

   ```bash
   npm run db:setup
   ```

   This applies `db/001_init.sql` using the driver the app already depends on,
   so no `psql` install is needed. Running it again is harmless — every
   statement is `if not exists`.

A failed write never costs a customer their order — the same rule the email
notifier follows. If the database is unreachable the order still completes and
the log and your inbox still hold a full copy.

## Taking payment online

When you want card or wallet checkout, the change is contained:

1. Add your processor's SDK and keys.
2. In `submitOrder`, create a payment intent from the server-computed total —
   never a total sent from the browser.
3. Replace the WhatsApp handoff in `components/forms/Handoff.tsx` with the
   processor's confirmation step.

The totals are already computed server-side in `submitOrder`, which is the part
that usually has to be rewritten. It does not here.

## Before going live

- [x] Real business name, phone, WhatsApp number and email in `src/lib/site.ts`
- [x] Email notifications wired into `record()` — set `RESEND_API_KEY` to switch them on
- [x] `metadataBase` set, driven by `site.url` in `src/lib/site.ts`
- [ ] Real prices in `src/lib/catalog.ts`
- [ ] Confirm the WhatsApp number receives messages
- [ ] Point `chefjayskp.com` at the Vercel project (Settings → Domains)
- [ ] Verify your sending domain with Resend, then set `ORDER_EMAIL_FROM`
- [ ] Product photography — `public/images/` is AI-generated placeholder work
- [ ] Real Instagram and TikTok links in `site.socials`
- [ ] Database connected (`vercel install neon`) and `npm run db:setup` run
- [ ] `ADMIN_PASSWORD` and `ADMIN_SESSION_SECRET` set for `/admin`
