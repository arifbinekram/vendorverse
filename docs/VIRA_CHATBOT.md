# Vira — AI Support Chatbot (Al Nahian)

Vira VendorVerse-এর AI chatbot। বাংলা + English (Banglish-ও বোঝে), voice input/output, আর সব উত্তর database-এর আসল data থেকে।

## কীভাবে কাজ করে

```
Browser (/help)  ──►  Next.js  /api/help  ──►  PostgreSQL   (chat save: SupportConversation, SupportMessage)
   🎤 / 🔊                  │
                            └──► NestJS backend (API_URL) ──► PostgreSQL (product, voucher, campaign, order)
                            └──► Gemini (optional key) — database-এর তথ্য context হিসেবে পেয়ে স্বাভাবিক উত্তর লেখে
```

| File | কাজ |
| --- | --- |
| `frontend/src/lib/chatbot/language.ts` | বাংলা / English / Banglish চেনা |
| `frontend/src/lib/chatbot/intent.ts` | order, return, payment, delivery, voucher, product… বোঝা |
| `frontend/src/lib/chatbot/policies.ts` | দোকানের নিয়ম — **team-এর আসল policy এখানে লিখুন** |
| `frontend/src/lib/chatbot/store-data.ts` | backend API থেকে product / voucher / campaign / order আনা |
| `frontend/src/lib/chatbot/search.ts` | product খোঁজা, budget বোঝা, suggest করা |
| `frontend/src/lib/chatbot/reply.ts` | উত্তর বানানো (Gemini + নিজস্ব fallback) |
| `frontend/src/app/api/help/route.ts` | chat API + database-এ save |
| `frontend/src/components/help/useVoice.ts` | 🎤 কথা→লেখা, 🔊 লেখা→কথা |
| `frontend/src/app/help/page.tsx` | chat UI (mic, language toggle, product card) |

## Safety
- Order দেখাতে **order number + email দুটোই** লাগে। (guest order only — backend-এর `/orders/lookup`)
- Bot কখনো password/card/OTP চায় না; order cancel/refund নিজে করে না।
- এক visitor অন্যের chat history দেখতে পায় না।
- Backend বন্ধ থাকলে bot ভাঙে না — জানায় যে data যুক্ত নেই।
