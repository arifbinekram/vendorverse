"use client";

import Link from "next/link";
import { FormEvent, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Bot, CheckCircle2, ChevronDown, CircleHelp, Clock3, Headphones, LifeBuoy, Mic, PackageCheck, RotateCcw, Search, Send, ShieldCheck, Sparkles, Square, Volume2, VolumeX, WalletCards } from "lucide-react";
import { useVoice, type VoiceLang } from "@/components/help/useVoice";

type ChatMessage = { id: string; role: string; content: string; createdAt: string };
type SuggestedProduct = { id: string; slug: string; title: string; price: number; originalPrice: number; rating: number; store: string; freeDelivery: boolean; returnDays: number; inStock: boolean };

// বাংলা অক্ষর থাকলে "bn" (message-এর ভাষা অনুযায়ী উত্তর পড়ে শোনানো হয়)
const hasBangla = (text: string) => /[\u0980-\u09FF]/.test(text);
const starter = [
  { icon: PackageCheck, title: "Orders", desc: "Track an order or delivery", prompt: "How can I track my order?" },
  { icon: WalletCards, title: "Payments", desc: "Payment methods and issues", prompt: "Which payment methods are supported?" },
  { icon: RotateCcw, title: "Returns & Refunds", desc: "Return policy and refund help", prompt: "How do I request a return or refund?" },
  { icon: ShieldCheck, title: "Warranty & Care", desc: "Warranty and product support", prompt: "How can I check a product warranty?" },
];
const faqs = [
  { q: "How do I track my order?", a: "Open your order details and use the tracking link when one is available. You can ask Vira for guidance, but live courier tracking is not connected in this demo." },
  { q: "When will I receive my refund?", a: "Refund timing depends on the return approval and payment provider. Keep your order number ready when contacting support." },
  { q: "Can I change my delivery address?", a: "Address changes may only be possible before dispatch. Contact support with your order number; never share passwords or OTPs." },
  { q: "How do I contact a human agent?", a: "This starter demonstrates the chat UI and saved history. Live human-agent handoff needs a support team integration." },
];

export default function HelpCenterPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [conversationId, setConversationId] = useState("");
  const [visitorId, setVisitorId] = useState("");
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [search, setSearch] = useState("");
  const [expandedFaq, setExpandedFaq] = useState<number | null>(0);
  const [error, setError] = useState("");
  const [voiceLang, setVoiceLang] = useState<VoiceLang>("bn"); // 🎤-এ কোন ভাষায় কথা বলবেন
  const [autoSpeak, setAutoSpeak] = useState(false); // উত্তর নিজে থেকে পড়ে শোনাবে কিনা
  const [suggestions, setSuggestions] = useState<Record<string, SuggestedProduct[]>>({}); // assistant message id → product card
  const bottomRef = useRef<HTMLDivElement>(null);
  const autoSpeakRef = useRef(false);
  const sendRef = useRef<(text?: string, viaVoice?: boolean) => Promise<void>>(async () => {});
  const voice = useVoice({
    onInterim: (text) => setInput(text),
    onFinalTranscript: (text) => { setInput(""); void sendRef.current(text, true); },
  });


  useEffect(() => {
    const loadConversation = async () => {
      const id = localStorage.getItem("vv-help-conversation");
      let visitor = localStorage.getItem("vv-help-visitor");

      if (!visitor) {
        visitor = crypto.randomUUID();
        localStorage.setItem("vv-help-visitor", visitor);
      }

      if (id) {
        try {
          const response = await fetch(
            `/api/help?conversationId=${encodeURIComponent(id)}&visitorId=${encodeURIComponent(visitor)}`
          );
          const data = await response.json();

          if (Array.isArray(data.messages)) {
            setConversationId(id);
            setMessages(data.messages);
          }
        } catch {
          // Conversation history could not be loaded.
        }
      }

      setVisitorId(visitor);
    };

    void loadConversation();
  }, []);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, sending]);

  async function sendMessage(text = input, viaVoice = false) {
    const message = text.trim();
    if (!message || sending) return;
    setInput(""); setSending(true); setError("");
    try {
      const res = await fetch("/api/help", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message, conversationId: conversationId || null, visitorId }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Message could not be sent.");
      if (data.conversationId) { setConversationId(data.conversationId); localStorage.setItem("vv-help-conversation", data.conversationId); }
      setMessages(prev => [...prev, ...data.messages]);
      const reply: ChatMessage | undefined = data.messages?.[1];
      if (reply && Array.isArray(data.suggestions) && data.suggestions.length) setSuggestions(prev => ({ ...prev, [reply.id]: data.suggestions }));
      // 🎤 দিয়ে বললে বা 🔊 অন থাকলে উত্তর পড়ে শোনানো
      if (reply && (viaVoice || autoSpeakRef.current)) voice.speak(reply.content, hasBangla(reply.content) ? "bn" : "en");
    } catch (e) { setError(e instanceof Error ? e.message : "Something went wrong. Please try again."); setInput(message); }
    finally { setSending(false); }
  }
  useEffect(() => { sendRef.current = sendMessage; });
  function toggleAutoSpeak() { const next = !autoSpeak; setAutoSpeak(next); autoSpeakRef.current = next; if (!next) voice.stopSpeaking(); }
  function toggleMic() { if (voice.listening) voice.stopListening(); else voice.startListening(voiceLang); }
  function onSubmit(e: FormEvent<HTMLFormElement>) { e.preventDefault(); void sendMessage(); }
  const filteredFaqs = faqs.filter(f => `${f.q} ${f.a}`.toLowerCase().includes(search.toLowerCase()));

  return <main className="help-page">
    <div className="help-mini-top"><div className="help-shell"><span>Welcome to <b>VendorVerse</b> — support that listens.</span><div><Link href="/">Shop</Link><span>English / বাংলা</span><span><i className="help-online-dot"/> Support online</span></div></div></div>
    <header className="help-header"><div className="help-shell help-header-inner"><Link className="help-brand" href="/"><span className="help-brand-icon"><Headphones size={24}/></span><span>vendor<span>verse</span><small>SHOP SMART. LIVE BETTER.</small></span></Link><div className="help-header-search"><Search size={18}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search help articles, FAQs, or ask Vira..."/><button onClick={() => document.getElementById("help-chat-input")?.focus()}>Ask Vira</button></div><Link className="help-back-shop" href="/"><ArrowLeft size={16}/> Back to shop</Link></div></header>
    <section className="help-hero"><div className="help-shell help-hero-inner"><div><div className="help-hero-kicker"><Sparkles size={15}/> VENDORVERSE SUPPORT</div><h1>How can we <span>help you?</span></h1><p>Get quick answers, anytime. Chat with Vira, your AI customer-support assistant — in English or বাংলা.</p><div className="help-hero-points"><span><CheckCircle2 size={15}/> Quick answers</span><span><Clock3 size={15}/> 24/7 help</span><span><ShieldCheck size={15}/> Private conversation history</span></div></div><div className="help-hero-art"><div className="help-orbit orbit-one"/><div className="help-orbit orbit-two"/><div className="help-bot-illustration"><Bot size={65}/><span className="bot-spark spark-a">✦</span><span className="bot-spark spark-b">✧</span></div><div className="help-art-bubble">Hi! I&apos; Vira 👋<small>How can I help today?</small></div></div></div></section>
    <div className="help-shell help-content-grid">
      <aside className="help-sidebar"><div className="help-section-heading"><div><span className="help-overline">FIND YOUR ANSWER</span><h2>Browse by topic</h2></div><CircleHelp size={19}/></div><div className="help-topic-grid">{starter.map(({icon:Icon,title,desc,prompt})=><button key={title} className="help-topic-card" onClick={()=>void sendMessage(prompt)}><span className="help-topic-icon"><Icon size={20}/></span><span><b>{title}</b><small>{desc}</small></span><ArrowRight className="help-topic-arrow" size={15}/></button>)}</div>
      <section className="help-faq-panel"><div className="help-faq-title"><h3>Popular questions</h3><span>TOP FAQs</span></div>{filteredFaqs.map((faq,i)=><div className="help-faq-item" key={faq.q}><button onClick={()=>setExpandedFaq(expandedFaq===i?null:i)}>{faq.q}<ChevronDown size={16} className={expandedFaq===i?"faq-chevron-open":""}/></button>{expandedFaq===i&&<p>{faq.a}<button className="faq-ask" onClick={()=>void sendMessage(faq.q)}>Ask Vira <ArrowRight size={13}/></button></p>}</div>)}{filteredFaqs.length===0&&<p className="help-no-results">No matching FAQs. Ask Vira in the chat.</p>}</section>
      <div className="help-human-card"><span className="human-icon"><LifeBuoy size={20}/></span><div><b>Still need a hand?</b><p>Tell Vira what happened and get guided next steps.</p><button onClick={()=>document.getElementById("help-chat-input")?.focus()}>Start a conversation <ArrowRight size={14}/></button></div></div>
      </aside>
      <section className="help-chat-card"><div className="help-chat-top"><div className="help-agent-avatar"><Bot size={23}/><i/></div><div className="help-agent-meta"><h2>Vira <span>AI Customer Support</span></h2><p><i className="help-online-dot"/> Usually replies instantly <span>·</span> English & বাংলা</p></div><button className="help-chat-menu" title="Conversation saved to your browser and database"><ShieldCheck size={19}/></button></div><div className="help-chat-notice"><ShieldCheck size={15}/><span>Your messages and replies are saved in conversation history. Please don&apos;t share passwords, PINs, or OTPs.</span></div>
        <div className="help-chat-messages"><div className="help-chat-date">TODAY · VENDORVERSE SUPPORT</div><div className="help-message-row"><div className="help-message-avatar"><Bot size={16}/></div><div className="help-message-content"><span className="help-message-name">Vira <small>AI assistant</small></span><div className="help-bubble bot-bubble">Hi there! 👋 Welcome to VendorVerse Help Center.<br/><br/>I&apos;m Vira. I can help with orders, delivery, returns &amp; refunds, payments, and product questions. What can I help you with today?<div className="help-quick-prompts"><button onClick={()=>void sendMessage("How can I track my order?")}>📦 Track my order</button><button onClick={()=>void sendMessage("How do I request a return or refund?")}>↩ Returns & refunds</button><button onClick={()=>void sendMessage("৫০০০ টাকার মধ্যে ভালো কী কী পণ্য আছে?")}>🛍 পণ্য সাজেস্ট করো</button></div></div></div></div>
        {messages.map((m,i)=><div className={`help-message-row ${m.role==="user"?"customer-row":""}`} key={m.id || `${i}-${m.createdAt}`}><div className="help-message-avatar">{m.role==="user"?"N":<Bot size={16}/>}</div><div className="help-message-content"><span className="help-message-name">{m.role==="user"?"You":"Vira"} <small>{m.createdAt?new Date(m.createdAt).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"}):"just now"}</small></span><div className={`help-bubble ${m.role==="user"?"customer-bubble":"bot-bubble"}`}>{m.content}</div>{m.role!=="user"&&voice.ttsSupported&&<button type="button" className="help-speak-btn" onClick={()=>voice.speak(m.content, hasBangla(m.content)?"bn":"en")}><Volume2 size={13}/> Listen · শুনুন</button>}{suggestions[m.id]?.length ? <div className="help-product-cards">{suggestions[m.id].map(p=><Link key={p.id} href={`/products/${p.slug}`} className="help-product-card"><b>{p.title}</b><span className="help-product-price">৳{p.price.toLocaleString("en-IN")} <s>৳{p.originalPrice.toLocaleString("en-IN")}</s></span><small>★ {p.rating} · {p.store}{p.freeDelivery?" · Free delivery":""} · {p.inStock?"In stock":"Out of stock"}</small></Link>)}</div> : null}</div></div>)}
        {sending&&<div className="help-message-row"><div className="help-message-avatar"><Bot size={16}/></div><div className="help-bubble bot-bubble help-typing"><i/><i/><i/> Vira is typing</div></div>}{error&&<div className="help-error">{error}</div>}<div ref={bottomRef}/></div>
        <form className="help-chat-compose has-voice" onSubmit={onSubmit}>
          <input id="help-chat-input" value={input} onChange={e=>setInput(e.target.value)} placeholder={voice.listening ? (voiceLang==="bn" ? "শুনছি… বলুন" : "Listening… speak now") : "Type or tap the mic — English or বাংলা..."} maxLength={3000}/>
          {voice.micSupported && <button type="button" className={`help-mic-btn ${voice.listening?"is-listening":""}`} onClick={toggleMic} aria-label={voice.listening?"Stop listening":"Speak your question"} title={voice.listening?"Stop":"Speak"}>{voice.listening?<Square size={16}/>:<Mic size={18}/>}</button>}
          <button type="submit" disabled={sending||!input.trim()} aria-label="Send message"><Send size={18}/></button>
          <div className="help-voice-bar">
            {voice.micSupported && <span className="help-voice-lang" role="group" aria-label="Voice language"><button type="button" className={voiceLang==="bn"?"on":""} onClick={()=>setVoiceLang("bn")}>বাংলা</button><button type="button" className={voiceLang==="en"?"on":""} onClick={()=>setVoiceLang("en")}>English</button></span>}
            {voice.ttsSupported && <button type="button" className={`help-voice-toggle ${autoSpeak?"on":""}`} onClick={toggleAutoSpeak}>{autoSpeak?<Volume2 size={14}/>:<VolumeX size={14}/>} Read replies aloud · উত্তর শোনান</button>}
            {voice.speaking && <button type="button" className="help-voice-toggle on" onClick={voice.stopSpeaking}><Square size={12}/> Stop</button>}
          </div>
          {voice.voiceError && <div className="help-voice-error">{voice.voiceError}</div>}
          {!voice.hasBanglaVoice && voiceLang==="bn" && autoSpeak && <div className="help-voice-error">No Bangla voice found on this device — install a Bangla voice in system settings. / এই ডিভাইসে বাংলা কণ্ঠ নেই।</div>}
          <small>Press Enter to send · Replies and chat history are stored in PostgreSQL</small>
        </form>
        <div className="help-chat-footer"><span><ShieldCheck size={13}/> Secure support experience</span><span>Powered by <b>Vira AI</b></span></div>
      </section>
    </div>
    <footer className="help-footer"><div className="help-shell"><Link className="help-footer-brand" href="/"><Headphones size={17}/> VendorVerse</Link><span>Need help? Vira is here for you. <span className="help-footer-dot">•</span> <Link href="/">Continue shopping <ArrowRight size={13}/></Link></span><small>© 2026 VendorVerse. Support starter experience.</small></div></footer>
  </main>;
}
