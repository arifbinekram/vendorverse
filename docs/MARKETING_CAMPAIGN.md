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
- **Vouchers** can belong to a campaign or to all products. Visitors collect them on the
  homepage, a campaign page or `/vouchers`. Until login exists, each browser gets a random
  `visitorId` (localStorage) and claims are saved per visitor.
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
from the database. The help-center tables are also defined in this schema so one
`prisma db push` creates every table in the shared database.

## API

| Method | Route | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/categories?placement=sidebar\|tiles` | Public | Homepage menu and tiles |
| `GET` | `/api/campaigns?placement=home` | Public | Live banner campaigns |
| `GET` | `/api/campaigns` | Public | Live and upcoming campaigns |
| `GET` | `/api/campaigns/current/flash-sale` | Public | Live Flash Sale and its products |
| `GET` | `/api/campaigns/:slug` | Public | Campaign page: campaign, products, vouchers |
| `GET` | `/api/vouchers[?placement=home]` | Public | Live vouchers |
| `GET` | `/api/vouchers/claimed?visitorId=` | Public | Voucher ids this visitor collected |
| `POST` | `/api/vouchers/:id/collect` | Public | Collect a voucher `{ visitorId }` |
| `POST` | `/api/vouchers/validate` | Public | Checkout check `{ code, subtotal, visitorId? }` → discount |
| `POST` | `/api/vouchers/redeem` | Public | Mark a voucher used after an order `{ code, visitorId? }` |
| `GET` | `/api/coins?visitorId=` | Public | Streak, balance, checked in today |
| `POST` | `/api/coins/check-in` | Public | Today's check-in `{ visitorId }` |
| `GET` `POST` | `/api/admin/campaigns` | `x-admin-token` | List / create campaigns |
| `GET` `PUT` `DELETE` | `/api/admin/campaigns/:id` | `x-admin-token` | Read / update / delete a campaign |
| `PUT` | `/api/admin/campaigns/:id/products` | `x-admin-token` | Replace the campaign's product list |
| `GET` `POST` | `/api/admin/vouchers` | `x-admin-token` | List / create vouchers |
| `PUT` `DELETE` | `/api/admin/vouchers/:id` | `x-admin-token` | Update / delete a voucher |

### For the Orders module

At checkout call `POST /api/vouchers/validate` with the cart subtotal. A valid answer looks like
`{ "valid": true, "discount": 150, "freeShipping": false, "message": "৳150 discount applied." }`.
After the order is saved, call `POST /api/vouchers/redeem` so the voucher counts as used.

## Pages

| Route | What it shows |
| --- | --- |
| `/` | Banners, Flash Sale, voucher card and VV Coins from the database |
| `/campaigns` | Live and upcoming campaigns |
| `/campaign/[slug]` | Campaign banner, countdown, vouchers and deal products |
| `/vouchers` | All live vouchers |
| `/admin/campaigns` | Create/edit campaigns, set deal prices, start/end/turn off, manage vouchers |

## Seed data

`npm run db:seed` (in `backend/`) creates seven campaigns relative to the day it runs:
four live banner campaigns (12.12 Grand Sale, Electronics Week, Fresh Grocery Days,
VV Mall Brand Days), a Flash Sale ending tomorrow at 11:59 pm, an upcoming New Year Sale
and an ended 11.11 Mega Sale, plus seven vouchers. Re-running the seed resets them.
