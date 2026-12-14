"use client";

// Vira voice — browser-এর নিজস্ব Web Speech API (বাড়তি টাকা/API key লাগে না)
//  🎤 কথা → লেখা (SpeechRecognition): Chrome / Edge / Android Chrome / Safari-তে চলে, Firefox-এ চলে না
//  🔊 লেখা → কথা (speechSynthesis): বাংলা কণ্ঠ নির্ভর করে device-এর উপর (Android/Windows/Mac-এ সাধারণত থাকে)

import { useCallback, useEffect, useRef, useState } from "react";

export type VoiceLang = "bn" | "en";

type RecognitionResultEvent = { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>; resultIndex: number };
type RecognitionErrorEvent = { error: string };
type RecognitionLike = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((event: RecognitionResultEvent) => void) | null;
  onerror: ((event: RecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type RecognitionCtor = new () => RecognitionLike;

const LOCALE: Record<VoiceLang, string> = { bn: "bn-BD", en: "en-US" };

function getRecognitionCtor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

// উত্তর পড়ে শোনানোর আগে emoji, markdown, bullet, link সরানো — নইলে অদ্ভুত শোনায়
export function cleanForSpeech(text: string): string {
  return text
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/[*_`#>~]/g, " ")
    .replace(/[•·●▪]/g, ". ")
    .replace(/\p{Extended_Pictographic}/gu, " ")
    .replace(/৳\s?([\d,\u09E6-\u09EF]+)/g, "$1 টাকা")
    .replace(/\s*\n+\s*/g, ". ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

// Chrome লম্বা লেখা মাঝপথে থামিয়ে দেয় — বাক্য ধরে ছোট টুকরো করে পড়ি
function chunk(text: string): string[] {
  const parts = text.match(/[^.!?।]+[.!?।]*/g) ?? [text];
  const chunks: string[] = [];
  let current = "";
  for (const part of parts) {
    if ((current + part).length > 180 && current) {
      chunks.push(current.trim());
      current = part;
    } else current += part;
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

export function useVoice(options: { onFinalTranscript: (text: string) => void; onInterim: (text: string) => void }) {
  const { onFinalTranscript, onInterim } = options;
  const recognitionRef = useRef<RecognitionLike | null>(null);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const handlers = useRef({ onFinalTranscript, onInterim });
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [micSupported, setMicSupported] = useState(false);
  const [ttsSupported, setTtsSupported] = useState(false);
  const [hasBanglaVoice, setHasBanglaVoice] = useState(true);
  const [voiceError, setVoiceError] = useState("");

  useEffect(() => {
    handlers.current = { onFinalTranscript, onInterim };
  });

  useEffect(() => {
    // browser-এ সমর্থন আছে কিনা — mount হওয়ার পরেই জানা যায় (server-এ window নেই)
    const mic = getRecognitionCtor() !== null;
    const tts = typeof window !== "undefined" && "speechSynthesis" in window;
    const frame = requestAnimationFrame(() => {
      setMicSupported(mic);
      setTtsSupported(tts);
    });
    if (!tts) return () => cancelAnimationFrame(frame);
    const loadVoices = () => {
      voicesRef.current = window.speechSynthesis.getVoices();
      setHasBanglaVoice(voicesRef.current.length === 0 || voicesRef.current.some((voice) => voice.lang.toLowerCase().startsWith("bn")));
    };
    loadVoices();
    window.speechSynthesis.addEventListener("voiceschanged", loadVoices);
    return () => {
      cancelAnimationFrame(frame);
      window.speechSynthesis.removeEventListener("voiceschanged", loadVoices);
      window.speechSynthesis.cancel();
      recognitionRef.current?.abort();
    };
  }, []);

  const stopSpeaking = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  const speak = useCallback((text: string, lang: VoiceLang) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const clean = cleanForSpeech(text);
    if (!clean) return;
    window.speechSynthesis.cancel();
    const voice = voicesRef.current.find((v) => v.lang.toLowerCase().replace("_", "-").startsWith(lang)) ?? null;
    const pieces = chunk(clean);
    setSpeaking(true);
    pieces.forEach((piece, index) => {
      const utterance = new SpeechSynthesisUtterance(piece);
      utterance.lang = LOCALE[lang];
      if (voice) utterance.voice = voice;
      utterance.rate = lang === "bn" ? 0.95 : 1;
      if (index === pieces.length - 1) {
        utterance.onend = () => setSpeaking(false);
        utterance.onerror = () => setSpeaking(false);
      }
      window.speechSynthesis.speak(utterance);
    });
  }, []);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
  }, []);

  const startListening = useCallback(
    (lang: VoiceLang) => {
      const Ctor = getRecognitionCtor();
      if (!Ctor) {
        setVoiceError("Voice input is not supported in this browser. Please use Chrome, Edge or Safari. / এই ব্রাউজারে ভয়েস চলে না — Chrome বা Edge ব্যবহার করুন।");
        return;
      }
      setVoiceError("");
      stopSpeaking(); // bot কথা বললে আগে থামাই, নইলে নিজের কণ্ঠ নিজেই শুনে ফেলে
      recognitionRef.current?.abort();
      const recognition = new Ctor();
      recognition.lang = LOCALE[lang];
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;
      let finalText = "";
      recognition.onresult = (event) => {
        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const transcript = result[0]?.transcript ?? "";
          if (result.isFinal) finalText += transcript;
          else interim += transcript;
        }
        handlers.current.onInterim((finalText + interim).trim());
      };
      recognition.onerror = (event) => {
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          setVoiceError("Microphone permission is blocked. Allow the mic in your browser settings. / মাইক্রোফোনের অনুমতি দিন।");
        } else if (event.error === "no-speech") {
          setVoiceError("I didn't hear anything. Try again. / কিছু শুনতে পাইনি, আবার বলুন।");
        } else if (event.error === "language-not-supported") {
          setVoiceError("This language is not supported for voice input on your device. / এই ভাষায় ভয়েস ইনপুট আপনার ডিভাইসে চলছে না।");
        } else if (event.error !== "aborted") {
          setVoiceError(`Voice error: ${event.error}`);
        }
      };
      recognition.onend = () => {
        setListening(false);
        recognitionRef.current = null;
        const text = finalText.trim();
        if (text) handlers.current.onFinalTranscript(text);
        else handlers.current.onInterim("");
      };
      recognitionRef.current = recognition;
      try {
        recognition.start();
        setListening(true);
      } catch {
        setListening(false);
      }
    },
    [stopSpeaking],
  );

  return { listening, speaking, micSupported, ttsSupported, hasBanglaVoice, voiceError, setVoiceError, startListening, stopListening, speak, stopSpeaking };
}
