"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

import { marketplaceRequest, type Coordinate, type LiveLocation, type LiveSource, type Order } from "@/lib/marketplace";

const DeliveryTrackingMap = dynamic(() => import("@/components/map/DeliveryTrackingMap"), {
  ssr: false,
  loading: () => <div className="vv-map-frame grid place-items-center text-sm text-muted">Loading map…</div>,
});

const POLL_MS = 5_000;
const STALE_AFTER_MS = 45_000;
const FALLBACK_SPEED_KMH = 20; // typical city riding speed, used only for the rough ETA

function endpointFor(order: Order, source: LiveSource): { path: string; adminToken?: string } {
  if (source.kind === "customer") {
    return { path: `orders/mine/${encodeURIComponent(order.orderNumber)}/location` };
  }
  if (source.kind === "admin") {
    return { path: `orders/admin/${encodeURIComponent(order.id)}/location`, adminToken: source.token };
  }
  const query = new URLSearchParams({ orderNumber: order.orderNumber, email: source.email });
  return { path: `orders/lookup/location?${query.toString()}` };
}

function distanceKm(a: Coordinate, b: Coordinate): number {
  const rad = (value: number) => (value * Math.PI) / 180;
  const dLat = rad(b.latitude - a.latitude);
  const dLng = rad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

function formatAge(ms: number): string {
  const seconds = Math.max(0, Math.round(ms / 1000));
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.round(seconds / 60);
  return minutes < 60 ? `${minutes} min ago` : `${Math.round(minutes / 60)} h ago`;
}

export default function LiveTracking({ order, source }: { order: Order; source: LiveSource }) {
  const [data, setData] = useState<LiveLocation | null>(null);
  const [connectionError, setConnectionError] = useState(false);
  const [trail, setTrail] = useState<[number, number][]>([]);
  const [now, setNow] = useState(() => Date.now());
  const { path, adminToken } = endpointFor(order, source);

  useEffect(() => {
    let cancelled = false;
    let running = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function tick() {
      if (running) return;
      running = true;
      if (document.visibilityState === "visible") {
        try {
          const next = await marketplaceRequest<LiveLocation>(path, adminToken ? { headers: { "x-admin-token": adminToken } } : {});
          if (cancelled) return;
          setData(next);
          setConnectionError(false);
          if (next.courier) {
            const point: [number, number] = [next.courier.latitude, next.courier.longitude];
            setTrail((current) => {
              const last = current[current.length - 1];
              if (last && last[0] === point[0] && last[1] === point[1]) return current;
              return [...current, point].slice(-200);
            });
          }
        } catch {
          if (!cancelled) setConnectionError(true);
        }
      }
      running = false;
      if (!cancelled) {
        clearTimeout(timer);
        timer = setTimeout(tick, POLL_MS);
      }
    }

    const onVisible = () => {
      if (document.visibilityState === "visible") {
        clearTimeout(timer);
        void tick();
      }
    };

    void tick();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [path, adminToken]);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const courier = data?.courier ?? null;
  const destination = data?.destination ?? null;
  const ageMs = courier ? now - new Date(courier.updatedAt).getTime() : 0;
  const stale = !!courier && ageMs > STALE_AFTER_MS;

  let km: number | null = null;
  let minutes: number | null = null;
  if (courier && destination) {
    km = distanceKm(courier, destination);
    const speedKmh = courier.speed !== null && courier.speed * 3.6 > 5 ? courier.speed * 3.6 : FALLBACK_SPEED_KMH;
    minutes = Math.max(1, Math.round((km / speedKmh) * 60));
  }
  const distance = km === null ? null : km < 1 ? `${Math.max(50, Math.round((km * 1000) / 50) * 50)} m` : `${km.toFixed(1)} km`;
  const arriving = km !== null && km < 0.1;

  let headline = "Your order is on the way";
  if (courier && stale) headline = "Rider signal lost";
  else if (courier && arriving) headline = "Your rider is arriving now";
  else if (courier && minutes !== null) headline = `Arriving in about ${minutes} min`;
  else if (courier) headline = "Your rider is on the way";

  const details = courier
    ? [
        distance ? `${distance} away` : null,
        data?.riderName ? `Rider ${data.riderName}` : null,
        stale ? `Last seen ${formatAge(ageMs)}` : `Updated ${formatAge(ageMs)}`,
      ].filter(Boolean).join(" · ")
    : "The live map starts moving as soon as the rider begins sharing their location.";

  return (
    <section aria-label="Live delivery tracking" className="space-y-3">
      {(courier || destination) && <DeliveryTrackingMap courier={courier} destination={destination} trail={trail} tall />}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-white p-4">
        <div className="min-w-0">
          <p className="text-lg font-bold">{headline}</p>
          <p aria-live="polite" className="mt-0.5 text-sm text-muted">
            {details}
            {minutes !== null && !stale && " · ETA is an estimate"}
            {connectionError && <span className="ml-1 text-amber-800">Reconnecting…</span>}
          </p>
        </div>
        {courier && !stale && (
          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">● Live</span>
        )}
        {courier && stale && (
          <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">Signal lost</span>
        )}
        {!courier && data && (
          <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-muted">Waiting for rider</span>
        )}
      </div>
    </section>
  );
}
