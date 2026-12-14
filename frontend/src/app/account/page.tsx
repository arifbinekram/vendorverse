"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

import {
  marketplaceRequest,
  type Customer,
  type SavedAddress,
} from "@/lib/marketplace";
import AddressPinPicker from "@/components/map/AddressPinPicker";
import type { Coordinates } from "@/components/map/AddressPinMap";

type CustomerProfile = Customer & { addresses: SavedAddress[] };

export default function AccountPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [coordinates, setCoordinates] = useState<Coordinates | null>(null);

  async function loadAccount() {
    const [customer, savedAddresses] = await Promise.all([
      marketplaceRequest<CustomerProfile>("customers/me"),
      marketplaceRequest<SavedAddress[]>("customers/me/addresses"),
    ]);
    setProfile(customer);
    setAddresses(savedAddresses);
  }

  useEffect(() => {
    void Promise.resolve().then(loadAccount).catch((requestError: unknown) => {
      setError(requestError instanceof Error ? requestError.message : "Could not load your account.");
    });
  }, []);

  async function addAddress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    const formElement = event.currentTarget;
    if (!coordinates) {
      setError("Pin your delivery location on the map before saving the address.");
      return;
    }
    const form = new FormData(formElement);
    try {
      await marketplaceRequest<SavedAddress>("customers/me/addresses", {
        method: "POST",
        body: JSON.stringify({
          label: String(form.get("label") ?? ""),
          recipient: String(form.get("recipient") ?? ""),
          phone: String(form.get("phone") ?? ""),
          addressLine: String(form.get("addressLine") ?? ""),
          city: String(form.get("city") ?? ""),
          postalCode: String(form.get("postalCode") ?? ""),
          ...coordinates,
        }),
      });
      formElement.reset();
      setCoordinates(null);
      await loadAccount();
      setNotice("Address saved.");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not save your address.");
    }
  }

  async function deleteAddress(id: string) {
    setError("");
    try {
      await marketplaceRequest(`customers/me/addresses/${encodeURIComponent(id)}`, { method: "DELETE" });
      await loadAccount();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not remove the address.");
    }
  }

  async function setDefaultAddress(id: string) {
    setError("");
    try {
      await marketplaceRequest(`customers/me/addresses/${encodeURIComponent(id)}/default`, {
        method: "PATCH",
        body: "{}",
      });
      await loadAccount();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not update the default address.");
    }
  }

  async function signOut() {
    setError("");
    try {
      await marketplaceRequest("auth/logout", { method: "POST", body: "{}" });
      router.push("/");
      router.refresh();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not sign out.");
    }
  }

  if (!profile && !error) return <div className="page-container py-8">Loading account...</div>;
  if (!profile) {
    return (
      <div className="page-container py-8">
        <h1 className="text-2xl font-bold">Your account</h1>
        <p role="alert" className="mt-3 text-red-700">{error}</p>
        <Link href="/login" className="mt-3 inline-block text-brand-700 underline">Sign in</Link>
      </div>
    );
  }

  return (
    <div className="page-container py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl font-bold">Your account</h1><p className="mt-1 text-muted">{profile.name} · {profile.email}</p></div>
        <div className="flex gap-4 text-sm">
          <Link href="/orders" className="font-semibold text-brand-700 hover:underline">My orders</Link>
          <Link href="/wishlist" className="font-semibold text-brand-700 hover:underline">Wishlist</Link>
          <button type="button" onClick={signOut} className="font-semibold text-red-700 hover:underline">Sign out</button>
        </div>
      </div>
      {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="mt-4 text-sm text-emerald-700">{notice}</p>}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-line bg-white p-5">
          <h2 className="text-lg font-bold">Saved addresses</h2>
          {addresses.length === 0 && <p className="mt-3 text-sm text-muted">No addresses saved yet.</p>}
          <div className="mt-3 space-y-3">
            {addresses.map((address) => (
              <article key={address.id} className="rounded-lg border border-line p-3">
                <div className="flex justify-between gap-3">
                  <div>
                    <p className="font-semibold">{address.label}{address.isDefault ? " · Default" : ""}</p>
                    <p className="mt-1 text-sm">{address.recipient} · {address.phone}</p>
                    <p className="text-sm text-muted">{address.addressLine}, {address.city} {address.postalCode}</p>
                    {address.latitude !== null && address.longitude !== null && (
                      <p className="mt-1 text-xs text-muted">Map pin: {address.latitude.toFixed(5)}, {address.longitude.toFixed(5)}</p>
                    )}
                  </div>
                  <button type="button" onClick={() => deleteAddress(address.id)} className="text-sm text-red-700 hover:underline">Remove</button>
                </div>
                {!address.isDefault && (
                  <button type="button" onClick={() => setDefaultAddress(address.id)} className="mt-2 text-sm text-brand-700 hover:underline">
                    Set as default
                  </button>
                )}
              </article>
            ))}
          </div>
        </section>
        <form onSubmit={addAddress} className="space-y-3 rounded-xl border border-line bg-white p-5">
          <h2 className="text-lg font-bold">Add an address</h2>
          {([
            ["label", "Label (Home, Work)", 2, 40],
            ["recipient", "Recipient name", 2, 100],
            ["phone", "Phone number", 7, 30],
            ["addressLine", "Street address", 5, 240],
            ["city", "City", 2, 100],
            ["postalCode", "Postal code", 0, 20],
          ] as const).map(([name, label, minLength, maxLength]) => (
            <label key={name} className="block text-sm font-medium">{label}
              <input
                name={name}
                minLength={Number(minLength) || undefined}
                maxLength={Number(maxLength)}
                required={name !== "postalCode"}
                className="mt-1 w-full rounded-lg border border-line px-3 py-2"
              />
            </label>
          ))}
          <AddressPinPicker coordinates={coordinates} onChange={setCoordinates} />
          <button className="rounded-lg bg-brand-600 px-4 py-2.5 font-semibold text-white">Save address</button>
        </form>
      </div>
    </div>
  );
}
