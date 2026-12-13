"use client";

import dynamic from "next/dynamic";
import type { Coordinates } from "./AddressPinMap";

const AddressPinMap = dynamic(() => import("./AddressPinMap"), {
  ssr: false,
  loading: () => <div className="vv-map-frame grid place-items-center text-sm text-muted">Loading map…</div>,
});

export default function AddressPinPicker({
  coordinates,
  onChange,
}: {
  coordinates: Coordinates | null;
  onChange: (coordinates: Coordinates) => void;
}) {
  return <AddressPinMap coordinates={coordinates} onChange={onChange} />;
}
