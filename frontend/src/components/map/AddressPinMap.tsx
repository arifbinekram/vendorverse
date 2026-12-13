"use client";

import L from "leaflet";
import { useEffect, useRef, useState } from "react";

export type Coordinates = { latitude: number; longitude: number };

const DHAKA: [number, number] = [23.8103, 90.4125];

const pinIcon = L.divIcon({
  className: "vv-map-pin-icon",
  html: '<span class="vv-map-pin"><span></span></span>',
  iconSize: [32, 42],
  iconAnchor: [16, 40],
});

export default function AddressPinMap({
  coordinates,
  onChange,
}: {
  coordinates: Coordinates | null;
  onChange: (coordinates: Coordinates) => void;
}) {
  const [locationError, setLocationError] = useState("");
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    const container = containerRef.current as (HTMLDivElement & { _leaflet_id?: number }) | null;
    if (!container) return;

    // Clear any leftover Leaflet instance id under React 19 StrictMode remounts.
    delete container._leaflet_id;

    const map = L.map(container, {
      center: coordinates ? [coordinates.latitude, coordinates.longitude] : DHAKA,
      zoom: coordinates ? 15 : 12,
      scrollWheelZoom: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);

    map.on("click", (event: L.LeafletMouseEvent) => {
      onChangeRef.current({ latitude: event.latlng.lat, longitude: event.latlng.lng });
    });

    mapRef.current = map;

    return () => {
      markerRef.current?.remove();
      markerRef.current = null;
      map.remove();
      mapRef.current = null;
      delete container._leaflet_id;
    };
    // Map initializes once per mount; coordinate changes are synced in the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!coordinates) {
      markerRef.current?.remove();
      markerRef.current = null;
      return;
    }

    const latLng: [number, number] = [coordinates.latitude, coordinates.longitude];
    if (!markerRef.current) {
      const marker = L.marker(latLng, { icon: pinIcon, draggable: true }).addTo(map);
      marker.on("dragend", () => {
        const point = marker.getLatLng();
        onChangeRef.current({ latitude: point.lat, longitude: point.lng });
      });
      markerRef.current = marker;
    } else {
      markerRef.current.setLatLng(latLng);
    }

    map.setView(latLng, Math.max(map.getZoom(), 15));
  }, [coordinates]);

  function useCurrentLocation() {
    setLocationError("");
    if (!navigator.geolocation) {
      setLocationError("Location access is not available in this browser. Select your location on the map.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => onChange({ latitude: coords.latitude, longitude: coords.longitude }),
      () => setLocationError("Could not get your location. Allow location access or select a point on the map."),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
    );
  }

  return (
    <section className="space-y-2" aria-label="Delivery location map">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold">Pin your delivery location</p>
          <p className="text-xs text-muted">Click the map or drag the pin to your exact address.</p>
        </div>
        <button type="button" onClick={useCurrentLocation} className="rounded-lg border border-line px-3 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-50">
          Use my location
        </button>
      </div>
      <div className="vv-map-frame">
        <div ref={containerRef} className="vv-address-map" />
      </div>
      {locationError && <p role="status" className="text-xs text-amber-800">{locationError}</p>}
      <p aria-live="polite" className="text-xs text-muted">
        {coordinates
          ? `Pinned: ${coordinates.latitude.toFixed(6)}, ${coordinates.longitude.toFixed(6)}`
          : "No location selected yet. Choose a point on the map to continue."}
      </p>
    </section>
  );
}
