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

## Current scope

This delivers customer address pinning and persists the destination on each order. Delivery pricing still uses the existing per-store fee, and rider GPS, shipment assignment, delivery zones, and live tracking are not implemented yet. OpenStreetMap attribution is shown on the map; loading its map tiles requires an internet connection.
