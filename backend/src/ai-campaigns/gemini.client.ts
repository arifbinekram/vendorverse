// Gemini API-র সাথে কথা বলার ছোট client — Al Nahian-এর Vira যে REST API ব্যবহার করে, সেটাই
import { Injectable } from "@nestjs/common";

// Gemini-র উত্তরের একটা অংশ: লেখা, বা কোনো tool ডাকার অনুরোধ (functionCall)
export type GeminiPart = {
  text?: string;
  functionCall?: { id?: string; name: string; args?: Record<string, unknown> };
  functionResponse?: { id?: string; name: string; response: Record<string, unknown> };
  thoughtSignature?: string; // Gemini-র ভেতরের চিন্তার চিহ্ন — পরের request-এ হুবহু ফেরত দিতে হয়
  [key: string]: unknown;
};
export type GeminiContent = { role: "user" | "model"; parts: GeminiPart[] };

// Gemini পাওয়া না গেলে (key নেই, internet নেই, quota শেষ) — এই error হলে service rule-based draft বানায়
export class GeminiError extends Error {}

@Injectable()
export class GeminiClient {
  // backend/.env-এ key আছে কিনা
  get configured(): boolean {
    return Boolean(process.env.GEMINI_API_KEY);
  }

  // কোন model (না দিলে Vira-র মতোই gemini-2.5-flash)
  get model(): string {
    return process.env.GEMINI_MODEL || "gemini-2.5-flash";
  }

  // একবার Gemini-কে ডাকা: পুরো কথোপকথন পাঠাই, model-এর উত্তর (content) ফেরত পাই
  async generate(body: Record<string, unknown>): Promise<GeminiContent> {
    const key = process.env.GEMINI_API_KEY;
    if (!key) throw new GeminiError("GEMINI_API_KEY is not set");
    const base = process.env.GEMINI_BASE_URL || "https://generativelanguage.googleapis.com"; // test-এ নকল server দেওয়া যায়

    let response: Response;
    try {
      response = await fetch(`${base}/v1beta/models/${encodeURIComponent(this.model)}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(25_000), // ২৫ সেকেন্ডে উত্তর না এলে বাদ
      });
    } catch (error) {
      throw new GeminiError(`could not reach Gemini: ${error instanceof Error ? error.message : "network error"}`);
    }

    const data = (await response.json().catch(() => null)) as {
      error?: { message?: string };
      candidates?: { content?: { parts?: GeminiPart[] }; finishReason?: string }[];
    } | null;
    if (!response.ok) {
      throw new GeminiError(`Gemini returned ${response.status}${data?.error?.message ? `: ${data.error.message}` : ""}`);
    }
    const candidate = data?.candidates?.[0];
    if (!candidate?.content?.parts?.length) {
      throw new GeminiError(`Gemini gave no answer${candidate?.finishReason ? ` (${candidate.finishReason})` : ""}`);
    }
    return { ...candidate.content, role: "model", parts: candidate.content.parts }; // হুবহু রাখি (thought signature-সহ)
  }
}
