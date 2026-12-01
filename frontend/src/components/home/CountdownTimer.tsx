"use client"; // প্রতি সেকেন্ডে সময় বদলায় — browser-এ চলতে হবে

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type CountdownTimerProps = {
  endsAt: string; // কোন সময় পর্যন্ত গুনবে (database-এর campaign সময়, ISO)
  label?: string; // সামনের লেখা: "Ending in" / "Starts in"
  tone?: "dark" | "light"; // সাদা background-এ dark, রঙিন banner-এ light
};

// 5 → "05"
const pad = (value: number) => String(value).padStart(2, "0");

// সেকেন্ড → ["2d", "05", "14", "37"] (১ দিনের কম হলে দিনের ঘর থাকে না)
function toParts(seconds: number): string[] {
  const days = Math.floor(seconds / 86400);
  const time = [Math.floor((seconds % 86400) / 3600), Math.floor((seconds % 3600) / 60), seconds % 60].map(pad);
  return days > 0 ? [`${days}d`, ...time] : time;
}

// "Ending in 02 : 14 : 37" — কালো ছোট বাক্সে (দিন) ঘণ্টা : মিনিট : সেকেন্ড
export default function CountdownTimer({ endsAt, label = "Ending in", tone = "dark" }: CountdownTimerProps) {
  const router = useRouter();
  // শুরুতে null — server-এ সময় হিসাব করি না (তাহলে browser-এর সময়ের সাথে মিলত না)
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  useEffect(() => {
    const target = new Date(endsAt).getTime(); // শেষ হওয়ার মুহূর্ত
    let refreshed = false;
    // বাকি সেকেন্ড হিসাব করে state-এ রাখা
    const tick = () => {
      const left = Math.max(0, Math.floor((target - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left === 0 && !refreshed) {
        refreshed = true;
        router.refresh(); // সময় শেষ → server থেকে page নতুন করে (campaign-এর অবস্থা বদলে যাবে)
      }
    };
    const first = setTimeout(tick, 0); // প্রথমবার সাথে সাথেই
    const timer = setInterval(tick, 1000); // তারপর প্রতি সেকেন্ডে
    return () => {
      clearTimeout(first); // component সরে গেলে timer বন্ধ
      clearInterval(timer);
    };
  }, [endsAt, router]);

  const parts = secondsLeft === null ? ["--", "--", "--"] : toParts(secondsLeft);
  const hasDays = parts.length === 4; // প্রথম ঘরটা দিন কিনা

  return (
    <span className={`flex items-center gap-1 text-xs ${tone === "light" ? "text-white/85" : "text-muted"}`} aria-live="off">
      <span className="mr-1 hidden sm:inline">{label}</span>
      {parts.map((part, i) => (
        <span key={i} className="flex items-center gap-1">
          <span className="rounded-md bg-ink px-1.5 py-1 font-bold tabular-nums text-white">{part}</span>
          {/* ঘণ্টা:মিনিট:সেকেন্ডের মাঝে ":" — দিনের পরে নয় */}
          {i < parts.length - 1 && !(hasDays && i === 0) && (
            <b className={tone === "light" ? "text-white" : "text-ink"}>:</b>
          )}
        </span>
      ))}
    </span>
  );
}
