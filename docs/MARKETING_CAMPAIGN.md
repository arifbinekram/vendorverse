# Marketing Campaign

Daraz-style sales for VendorVerse: timed campaigns with their own page and deal prices,
a Flash Sale with a live countdown, collectable vouchers, and VV Coins daily check-in.
Everything is stored in PostgreSQL and read through the NestJS API.

## How it works

- A **campaign** has a start and end time. Its status is calculated on every request:
  `UPCOMING` → `LIVE` → `ENDED` (or `OFF` when an admin turns it off).
- Live campaigns with **Show on homepage** become the homepage banner slides.
- The live campaign of type `FLASH_SALE` powers the homepage Flash Sale section; its
  countdown runs to the campaign's end time. Products saved with
  "Include in Flash Sale" in the product form are shown there too.
- Each campaign lists products at a **deal price** (never higher than the normal price)
  with its own campaign stock and sold count.
- While a campaign is live, its deal price **is the product's price everywhere**: homepage,
  search, category pages, the product page (with a campaign tag and countdown), the cart,
  checkout and the saved order. If a product is in several live campaigns, the cheapest deal
  wins. When the campaign stock runs out or the campaign ends, the normal price comes back.
  Every order adds to the campaign's sold count.
- **Vouchers** are shown on the homepage, campaign pages and `/vouchers`. Each browser gets a
  random `visitorId` (localStorage) and claims are saved per visitor. At checkout a visitor can
  apply a voucher they collected: the minimum spend is checked, the discount is shown in the
  order summary, and placing the order marks the voucher used (once per visitor) in the same
  database transaction as the order.
- **VV Coins**: one check-in per day, 7-day reward cycle (10 coins, 50 on day 7).

## Data model (backend/prisma/schema.prisma)

| Table | Purpose |
| --- | --- |
| `Campaign` | name, slug, type, banner text and colours, `startsAt`, `endsAt`, `isActive`, `showOnHome` |
| `CampaignProduct` | product in a campaign: `dealPrice`, `stockLimit`, `soldCount` |
| `Voucher` | code, type (`AMOUNT_OFF`, `PERCENT_OFF`, `FREE_SHIPPING`), value, min spend, quantity, time window |
| `VoucherClaim` | which visitor collected which voucher, and when it was used |
| `CoinCheckIn` | one row per visitor per day |

`Category` gained `icon`, `sidebarRank` and `tileRank` so the homepage menu and tiles come
from the database, and `parentId` so the 16 homepage tiles are sub-categories of the 12 menu
categories (a parent category page also lists its sub-categories' products). `Order` gained
`discount` and `voucherCode`. The help-center tables are also defined in this schema so one
`prisma db push` creates every table in the shared database.

## API

| Method | Route | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/categories?placement=sidebar\|tiles` | Public | Homepage menu and tiles |
| `GET` | `/api/categories/tree` | Public | All categories with sub-categories and product counts |
| `GET` | `/api/categories/:slug` | Public | One category, its parent and sub-categories |
| `GET` | `/api/browse?q=&category=&sort=&minPrice=&maxPrice=&mall=1&freeDelivery=1&limit=` | Public | Search, category and New Arrivals product lists |
| `GET` | `/api/campaigns?placement=home` | Public | Live banner campaigns |
| `GET` | `/api/campaigns` | Public | Live and upcoming campaigns |
| `GET` | `/api/campaigns/current/flash-sale` | Public | Live Flash Sale and its products |
| `GET` | `/api/campaigns/:slug` | Public | Campaign page: campaign, products, vouchers |
| `GET` | `/api/vouchers[?placement=home]` | Public | Live vouchers |
| `GET` | `/api/vouchers/claimed?visitorId=` | Public | Voucher ids this visitor collected |
| `POST` | `/api/vouchers/:id/collect` | Public | Collect a voucher `{ visitorId }` |
| `POST` | `/api/checkout/quote` | Public | Checkout summary `{ items, voucherCode?, visitorId? }` → campaign prices, shipping, discount, total |
| `GET` | `/api/coins?visitorId=` | Public | Streak, balance, checked in today |
| `POST` | `/api/coins/check-in` | Public | Today's check-in `{ visitorId }` |
| `GET` `POST` | `/api/admin/campaigns` | `x-admin-token` | List / create campaigns |
| `GET` `PUT` `DELETE` | `/api/admin/campaigns/:id` | `x-admin-token` | Read / update / delete a campaign |
| `PUT` | `/api/admin/campaigns/:id/products` | `x-admin-token` | Replace the campaign's product list |
| `GET` `POST` | `/api/admin/vouchers` | `x-admin-token` | List / create vouchers |
| `PUT` `DELETE` | `/api/admin/vouchers/:id` | `x-admin-token` | Update / delete a voucher |

### With the Orders module

`POST /api/orders` accepts two optional fields, `voucherCode` and `visitorId`. Inside the
order transaction the Orders service uses `CampaignPricingService` (deal prices and campaign
sold counts) and `VouchersService.redeemAtCheckout` (checks the voucher, marks it used). The
order stores `subtotal`, `shippingFee`, `discount`, `voucherCode` and
`total = subtotal + shippingFee − discount`. `POST /api/checkout/quote` uses the same rules, so
the checkout summary always matches the saved order. A voucher used on a cancelled order is
not restored.

## Pages

| Route | What it shows |
| --- | --- |
| `/` | Banners, Flash Sale, voucher card and VV Coins from the database |
| `/campaigns` | Live and upcoming campaigns |
| `/campaign/[slug]` | Campaign banner, countdown, vouchers and deal products |
| `/vouchers` | All live vouchers |
| `/checkout` (summary) | Campaign prices, voucher box with collected vouchers, discount and total |
| `/products/[slug]` (price tag) | Campaign name, countdown and saving above the price |
| `/admin/campaigns` | Create/edit campaigns, set deal prices, start/end/turn off, manage vouchers |

## Seed data

`npm run db:seed` (in `backend/`) creates seven campaigns relative to the day it runs:
four live banner campaigns (12.12 Grand Sale, Electronics Week, Fresh Grocery Days,
VV Mall Brand Days), a Flash Sale ending tomorrow at 11:59 pm, an upcoming New Year Sale
and an ended 11.11 Mega Sale, plus seven vouchers. Re-running the seed resets them.

## Homepage browsing

The links on the homepage, header, top bar and footer all open real pages:

| Route | What it shows |
| --- | --- |
| `/search?q=` | Header search: matches product name, brand and store (category names if nothing else matches); category, price, VV Mall and free-delivery filters; six sort orders |
| `/categories` | All 12 categories with their sub-categories and product counts |
| `/category/[slug]` | One category (and its sub-categories' products) with filters and sort |
| `/new-arrivals` | The 24 newest products |
| `/about`, `/contact`, `/how-to-buy`, `/returns`, `/express`, `/sell`, `/terms`, `/privacy` | Information pages |

Unknown links show a "page not found" screen with links back to Home, Categories and Campaigns.
