"use client";

import { use, useCallback, useEffect, useRef, useState } from "react";

import { marketplaceRequest, type Coordinate } from "@/lib/marketplace";

type RiderSession = {
  orderNumber: string;
  status: string;
  recipient: string;
  phone: string;
  addressLine: string;
  city: string;
  riderName: string | null;
  destination: Coordinate | null;
  canShare: boolean;
};

const SEND_EVERY_MS = 5_000;
const SESSION_REFRESH_MS = 15_000;

export default function RiderPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const [session, setSession] = useState<RiderSession | null>(null);
  const [sessionError, setSessionError] = useState("");
  const [sharing, setSharing] = useState(false);
  const [geoError, setGeoError] = useState("");
  const [sendError, setSendError] = useState("");
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [lastSent, setLastSent] = useState<Date | null>(null);

  const watchId = useRef<number | null>(null);
  const sendTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const latest = useRef<GeolocationPosition | null>(null);
  const wakeLock = useRef<WakeLockSentinel | null>(null);
  const sharingRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    async function loadSession() {
      try {
        const next = await marketplaceRequest<RiderSession>("orders/rider/session", { headers: { "x-rider-token": token } });
        if (cancelled) return;
        setSession(next);
        setSessionError("");
      } catch (error) {
        if (cancelled) return;
        setSessionError(error instanceof Error ? error.message : "Could not load this delivery.");
        stop();
      }
    }
    void loadSession();
    const id = setInterval(() => void loadSession(), SESSION_REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [token]);

  async function acquireWakeLock() {
    try {
      if ("wakeLock" in navigator) wakeLock.current = await navigator.wakeLock.request("screen");
    } catch {
      /* Wake lock is a best-effort extra. */
    }
  }

  // The browser drops the wake lock when the tab is hidden; take it again when the rider returns.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible" && sharingRef.current) void acquireWakeLock();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  const push = useCallback(async () => {
    const position = latest.current;
    if (!position) return;
    const { latitude, longitude, accuracy: acc, heading, speed } = position.coords;
    const body: Record<string, number> = { latitude, longitude };
    if (Number.isFinite(acc)) body.accuracy = acc;
    if (heading !== null && Number.isFinite(heading) && heading >= 0 && heading <= 360) body.heading = heading;
    if (speed !== null && Number.isFinite(speed) && speed >= 0) body.speed = speed;
    try {
      await marketplaceRequest<{ accepted: boolean }>("orders/rider/location", {
        method: "POST",
        headers: { "x-rider-token": token },
        body: JSON.stringify(body),
      });
      setLastSent(new Date());
      setSendError("");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not send your location.";
      setSendError(message);
      if (message.includes("no longer valid")) {
        setSessionError(message);
        stop();
      }
    }
  }, [token]);

  function stop() {
    sharingRef.current = false;
    setSharing(false);
    if (watchId.current !== null) navigator.geolocation?.clearWatch(watchId.current);
    watchId.current = null;
    if (sendTimer.current) clearInterval(sendTimer.current);
    sendTimer.current = null;
    void wakeLock.current?.release().catch(() => undefined);
    wakeLock.current = null;
  }

  function start() {
    setGeoError("");
    setSendError("");
    if (!navigator.geolocation) {
      setGeoError("This browser cannot share location. Try Chrome or Safari on your phone.");
      return;
    }
    sharingRef.current = true;
    setSharing(true);
    void acquireWakeLock();
    let firstFix = true;
    watchId.current = navigator.geolocation.watchPosition(
      (position) => {
        latest.current = position;
        setAccuracy(Math.round(position.coords.accuracy));
        setGeoError("");
        if (firstFix) {
          firstFix = false;
          void push();
        }
      },
      (error) => {
        setGeoError(
          error.code === error.PERMISSION_DENIED
            ? "Location permission was denied. Allow location access for this site in your browser settings, then tap Start again."
            : "Could not get your position. Turn on GPS and move to an open area.",
        );
        if (error.code === error.PERMISSION_DENIED) stop();
      },
      { enableHighAccuracy: true, maximumAge: 2_000, timeout: 20_000 },
    );
    sendTimer.current = setInterval(() => void push(), SEND_EVERY_MS);
  }

  useEffect(() => stop, []); // stop sharing when the page closes

  if (sessionError) {
    return (
      <div className="page-container py-8">
        <div role="alert" className="max-w-xl rounded-xl border border-line bg-white p-5">
          <h1 className="text-xl font-bold">Rider link unavailable</h1>
          <p className="mt-2 text-sm text-muted">{sessionError}</p>
          <p className="mt-2 text-sm text-muted">Ask the store admin for a new link if you still have this delivery.</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return <div className="page-container py-8 text-muted">Loading delivery…</div>;
  }

  const navigateUrl = session.destination
    ? `https://www.google.com/maps/dir/?api=1&destination=${session.destination.latitude},${session.destination.longitude}`
    : null;

  return (
    <div className="page-container py-8">
      <div className="max-w-xl space-y-4">
        <div>
          <h1 className="text-2xl font-bold">Delivery {session.orderNumber}</h1>
          {session.riderName && <p className="text-sm text-muted">Rider: {session.riderName}</p>}
        </div>

        <section className="rounded-xl border border-line bg-white p-5 text-sm">
          <p className="font-semibold">{session.recipient}</p>
          <p className="mt-1 text-muted">{session.addressLine}, {session.city}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a href={`tel:${session.phone.replace(/[^+\d]/g, "")}`} className="rounded-lg border border-line px-3 py-2 font-semibold hover:bg-brand-50">
              Call {session.phone}
            </a>
            {navigateUrl && (
              <a href={navigateUrl} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-line px-3 py-2 font-semibold hover:bg-brand-50">
                Open in Google Maps
              </a>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-line bg-white p-5">
          <h2 className="font-semibold">Share live location</h2>
          {!session.canShare && (
            <p className="mt-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
              Not ready yet. Sharing works once the store marks this order as Shipped (current status: {session.status}).
            </p>
          )}
          <p className="mt-2 text-sm text-muted">
            The customer sees your position on a map while sharing is on. Keep this page open with the screen on. Sharing stops automatically when the order is marked delivered.
          </p>
          {!sharing ? (
            <button onClick={start} disabled={!session.canShare} className="mt-4 w-full rounded-lg bg-brand-600 px-4 py-3 font-bold text-white disabled:opacity-60">
              Start sharing location
            </button>
          ) : (
            <button onClick={stop} className="mt-4 w-full rounded-lg border border-red-300 px-4 py-3 font-bold text-red-700 hover:bg-red-50">
              Stop sharing
            </button>
          )}
          <div aria-live="polite" className="mt-3 space-y-1 text-sm">
            {sharing && !geoError && !lastSent && <p className="text-muted">Getting your GPS position…</p>}
            {sharing && lastSent && !sendError && (
              <p className="text-emerald-700">● Sharing · last sent {lastSent.toLocaleTimeString()}{accuracy !== null ? ` · accuracy ±${accuracy} m` : ""}</p>
            )}
            {geoError && <p role="alert" className="text-red-700">{geoError}</p>}
            {sendError && <p role="alert" className="text-amber-800">{sendError}</p>}
          </div>
        </section>
      </div>
    </div>
  );
}
