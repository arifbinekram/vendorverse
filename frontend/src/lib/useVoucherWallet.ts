"use client"; // React hook — browser-এ চলে

import { useCallback, useEffect, useState } from "react";

import { callBackend } from "./backend";
import { getVisitorId } from "./visitor";

// এই visitor কোন voucher collect করেছে, আর collect করার function।
// homepage-এর card, campaign page আর /vouchers page — তিন জায়গাই এটা ব্যবহার করে।
export function useVoucherWallet() {
  const [collected, setCollected] = useState<string[]>([]); // collect করা voucher-এর id
  const [busyId, setBusyId] = useState<string | null>(null); // এখন কোনটা collect হচ্ছে
  const [error, setError] = useState("");

  // page খুললে database থেকে আগের collect করাগুলো আনা
  useEffect(() => {
    let cancelled = false; // component সরে গেলে আর state বদলাব না
    callBackend<string[]>(`/vouchers/claimed?visitorId=${encodeURIComponent(getVisitorId())}`)
      .then((ids) => {
        if (!cancelled) setCollected(ids);
      })
      .catch(() => {}); // না পেলে সবগুলো "Collect" দেখাবে
    return () => {
      cancelled = true;
    };
  }, []);

  // "Collect" চাপলে: backend-এ claim save, তারপর button "Collected"
  const collect = useCallback(async (voucherId: string) => {
    setBusyId(voucherId);
    setError("");
    try {
      await callBackend(`/vouchers/${voucherId}/collect`, { method: "POST", body: { visitorId: getVisitorId() } });
      setCollected((ids) => (ids.includes(voucherId) ? ids : [...ids, voucherId]));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not collect the voucher.");
    } finally {
      setBusyId(null);
    }
  }, []);

  return { collected, busyId, error, collect };
}
