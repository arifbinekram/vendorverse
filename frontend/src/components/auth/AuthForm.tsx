"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { marketplaceRequest, type Customer } from "@/lib/marketplace";

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const isRegister = mode === "register";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    const form = new FormData(event.currentTarget);
    try {
      await marketplaceRequest<{ customer: Customer }>(`auth/${mode}`, {
        method: "POST",
        body: JSON.stringify({
          ...(isRegister ? { name: String(form.get("name") ?? "") } : {}),
          email: String(form.get("email") ?? ""),
          password: String(form.get("password") ?? ""),
        }),
      });
      router.push("/account");
      router.refresh();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not sign in.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="page-container py-10">
      <form onSubmit={submit} className="mx-auto max-w-md space-y-4 rounded-2xl border border-line bg-white p-6 shadow-sm">
        <div>
          <p className="text-sm font-semibold text-brand-700">VendorVerse account</p>
          <h1 className="mt-1 text-2xl font-bold">{isRegister ? "Create your account" : "Sign in"}</h1>
          <p className="mt-2 text-sm text-muted">You can also place orders as a guest.</p>
        </div>
        {isRegister && (
          <label className="block text-sm font-medium">Name
            <input name="name" minLength={2} maxLength={100} required autoComplete="name" className="mt-1 w-full rounded-lg border border-line px-3 py-2" />
          </label>
        )}
        <label className="block text-sm font-medium">Email
          <input name="email" type="email" maxLength={254} required autoComplete="email" className="mt-1 w-full rounded-lg border border-line px-3 py-2" />
        </label>
        <label className="block text-sm font-medium">Password
          <input name="password" type="password" minLength={isRegister ? 10 : 1} maxLength={128} required autoComplete={isRegister ? "new-password" : "current-password"} className="mt-1 w-full rounded-lg border border-line px-3 py-2" />
          {isRegister && <span className="mt-1 block text-xs text-muted">Use at least 10 characters.</span>}
        </label>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <button disabled={submitting} className="w-full rounded-lg bg-brand-600 px-4 py-3 font-bold text-white disabled:opacity-60">
          {submitting ? "Please wait..." : isRegister ? "Create account" : "Sign in"}
        </button>
        <p className="text-sm text-muted">
          {isRegister ? "Already registered?" : "New to VendorVerse?"}{" "}
          <Link className="font-semibold text-brand-700 hover:underline" href={isRegister ? "/login" : "/signup"}>
            {isRegister ? "Sign in" : "Create an account"}
          </Link>
        </p>
      </form>
    </div>
  );
}
