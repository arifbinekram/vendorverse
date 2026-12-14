"use client";

import L from "leaflet";
import { useEffect, useRef, useState } from "react";

import type { Coordinate, CourierFix } from "@/lib/marketplace";

const DHAKA: [number, number] = [23.8103, 90.4125];
const MOVE_MS = 900;
const STALE_AFTER_MS = 45_000;

const destinationIcon = L.divIcon({
  className: "vv-map-pin-icon",
  html: '<span class="vv-map-pin"><span></span></span>',
  iconSize: [32, 42],
  iconAnchor: [16, 40],
});

function courierIcon(stale: boolean) {
  return L.divIcon({
    className: "vv-courier-icon",
    html: `<span class="vv-courier ${stale ? "vv-courier-stale" : ""}"><span class="vv-courier-pulse"></span><span class="vv-courier-dot">🛵</span></span>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  });
}

export default function DeliveryTrackingMap({
  courier,
  destination,
  trail,
  tall = false,
}: {
  courier: CourierFix | null;
  destination: Coordinate | null;
  trail: [number, number][];
  tall?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const courierMarkerRef = useRef<L.Marker | null>(null);
  const destinationMarkerRef = useRef<L.Marker | null>(null);
  const accuracyRef = useRef<L.Circle | null>(null);
  const trailRef = useRef<L.Polyline | null>(null);
  const animationRef = useRef<number | null>(null);
  const followRef = useRef(true);
  const [following, setFollowing] = useState(true);

  // Create the map once.
  useEffect(() => {
    const container = containerRef.current as (HTMLDivElement & { _leaflet_id?: number }) | null;
    if (!container) return;
    delete container._leaflet_id; // React StrictMode remount safety (same as AddressPinMap)

    const map = L.map(container, { center: DHAKA, zoom: 12, scrollWheelZoom: true });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);
    mapRef.current = map;

    const stopFollowing = () => {
      followRef.current = false;
      setFollowing(false);
    };
    container.addEventListener("pointerdown", stopFollowing);
    container.addEventListener("wheel", stopFollowing, { passive: true });

    return () => {
      container.removeEventListener("pointerdown", stopFollowing);
      container.removeEventListener("wheel", stopFollowing);
      if (animationRef.current !== null) cancelAnimationFrame(animationRef.current);
      courierMarkerRef.current = null;
      destinationMarkerRef.current = null;
      accuracyRef.current = null;
      trailRef.current = null;
      map.remove();
      mapRef.current = null;
      delete container._leaflet_id;
    };
  }, []);

  // Destination pin.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!destination) {
      destinationMarkerRef.current?.remove();
      destinationMarkerRef.current = null;
      return;
    }
    const latLng: [number, number] = [destination.latitude, destination.longitude];
    if (!destinationMarkerRef.current) {
      destinationMarkerRef.current = L.marker(latLng, { icon: destinationIcon, keyboard: false }).addTo(map);
    } else {
      destinationMarkerRef.current.setLatLng(latLng);
    }
  }, [destination]);

  // Rider marker, accuracy ring, trail and camera.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const destLatLng: [number, number] | null = destination ? [destination.latitude, destination.longitude] : null;

    if (!courier) {
      courierMarkerRef.current?.remove();
      courierMarkerRef.current = null;
      accuracyRef.current?.remove();
      accuracyRef.current = null;
      trailRef.current?.remove();
      trailRef.current = null;
      if (destLatLng) map.setView(destLatLng, 15);
      return;
    }

    const target: [number, number] = [courier.latitude, courier.longitude];
    const stale = Date.now() - new Date(courier.updatedAt).getTime() > STALE_AFTER_MS;

    if (!courierMarkerRef.current) {
      courierMarkerRef.current = L.marker(target, { icon: courierIcon(stale), zIndexOffset: 1000, keyboard: false }).addTo(map);
    } else {
      const marker = courierMarkerRef.current;
      marker.setIcon(courierIcon(stale));
      const from = marker.getLatLng();
      const startedAt = performance.now();
      if (animationRef.current !== null) cancelAnimationFrame(animationRef.current);
      const step = (time: number) => {
        const t = Math.min(1, (time - startedAt) / MOVE_MS);
        marker.setLatLng([from.lat + (target[0] - from.lat) * t, from.lng + (target[1] - from.lng) * t]);
        accuracyRef.current?.setLatLng(marker.getLatLng());
        animationRef.current = t < 1 ? requestAnimationFrame(step) : null;
      };
      animationRef.current = requestAnimationFrame(step);
    }

    if (courier.accuracy !== null && courier.accuracy <= 300) {
      if (!accuracyRef.current) {
        accuracyRef.current = L.circle(target, {
          radius: courier.accuracy,
          color: "#059669",
          weight: 1,
          fillOpacity: 0.08,
          interactive: false,
        }).addTo(map);
      } else {
        accuracyRef.current.setRadius(courier.accuracy);
      }
    } else {
      accuracyRef.current?.remove();
      accuracyRef.current = null;
    }

    if (trail.length > 1) {
      if (!trailRef.current) {
        trailRef.current = L.polyline(trail, { color: "#059669", weight: 4, opacity: 0.7, interactive: false }).addTo(map);
      } else {
        trailRef.current.setLatLngs(trail);
      }
    }

    if (followRef.current) {
      const points: [number, number][] = destLatLng ? [target, destLatLng] : [target];
      if (points.length === 1) map.setView(target, Math.max(map.getZoom(), 16));
      else map.fitBounds(L.latLngBounds(points), { padding: [48, 48], maxZoom: 17 });
    }
  }, [courier, destination, trail]);

  function recenter() {
    followRef.current = true;
    setFollowing(true);
    const map = mapRef.current;
    if (!map) return;
    const points: [number, number][] = [];
    if (courier) points.push([courier.latitude, courier.longitude]);
    if (destination) points.push([destination.latitude, destination.longitude]);
    if (points.length === 1) map.setView(points[0], 16);
    else if (points.length > 1) map.fitBounds(L.latLngBounds(points), { padding: [48, 48], maxZoom: 17 });
  }

  return (
    <div className={`vv-map-frame relative ${tall ? "vv-map-tall" : ""}`}>
      <div ref={containerRef} className="vv-address-map" />
      {!following && (
        <button
          type="button"
          onClick={recenter}
          className="absolute right-3 top-3 z-[500] rounded-lg bg-white px-3 py-2 text-xs font-semibold text-brand-700 shadow"
        >
          Follow rider
        </button>
      )}
    </div>
  );
}
