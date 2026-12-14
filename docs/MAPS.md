# Maps and Delivery Address Pins

VendorVerse now supports a real delivery pin on the customer map. The map uses Leaflet with OpenStreetMap tiles, so the project does not need a commercial map API key.

## What works

- Customers can click or drag a pin on the map, or use browser location access, when saving an address under `/account`.
- Saved address coordinates are reused on `/checkout`. Customers can move the pin before placing an order.
- Guest checkout also requires a pin. The order stores the delivery latitude and longitude for future tracking features.
- The backend checks that coordinates are valid latitude/longitude values and that both are supplied together.
- Addresses created before this change remain usable; their saved pin will need to be selected once at checkout.

The backend Prisma schema is the shared schema. Apply its additive nullable fields to the local database before trying the new address flow:

```powershell
cd backend
npm install
npm run db:generate
npm run db:push
npm run start:dev
```

In another terminal, start the frontend:

```powershell
cd frontend
npm install
npm run dev
```

Sign in, open `/account`, fill in an address, select its location on the map, and save it. Then add an item to the cart and open `/checkout`; the saved address and pin should be selected. If using browser location, allow location access for the local site. The map itself works by clicking or dragging without granting that permission.

## Live rider GPS tracking

Customers can watch the rider move on a map while an order is **Shipped**.

How it works:

1. In `/admin/orders`, once an order is Processing or Shipped, enter the rider's name and press **Create rider link**. Copy the link or send it through WhatsApp. Creating a new link disables the previous one.
2. The rider opens the link on their phone, allows location access, and taps **Start sharing location** after the admin marks the order **Shipped**. The page sends the GPS position every 5 seconds and keeps the screen awake.
3. The customer sees the rider's marker, a trail, distance and a rough ETA on the order card (`/orders` for signed-in customers, `/orders/lookup` for guests). The card polls every 5 seconds while the tab is visible.
4. When the order is marked Delivered or Cancelled, the rider link stops working and the stored position is deleted.

Privacy and security:

- Only the SHA-256 hash of the rider token is stored; the raw link is shown once to the admin.
- Only the latest position is stored, and it is only returned to the order's customer while the order is Shipped.
- The rider endpoints accept only the rider token (`x-rider-token` header); the server ignores updates faster than one per 1.5 seconds.

Requirements:

- Run `npm run db:push` in `backend` (adds the `DeliveryTracking` table).
- Browsers only allow GPS on **HTTPS** (or `localhost`). To test with a real phone, use an HTTPS deployment or a tunnel such as Cloudflare Tunnel or ngrok.
- Mobile browsers pause GPS when the screen is locked or the tab is in the background; the rider page requests a screen wake lock to reduce this.
- ETA is a straight-line estimate, not turn-by-turn routing.

## Current scope

This delivers customer address pinning and persists the destination on each order. Delivery pricing still uses the existing per-store fee, and delivery zones and turn-by-turn routing are not implemented. OpenStreetMap attribution is shown on the map; loading its map tiles requires an internet connection.
