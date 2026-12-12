import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateViraReply } from "@/lib/chatbot/reply";
import type { Lang } from "@/lib/chatbot/language";

// Vira chat API
//  GET  /api/help?conversationId=...&visitorId=...  → আগের chat ফেরত (database থেকে)
//  POST /api/help { message, conversationId?, visitorId? } → message + উত্তর database-এ save করে, উত্তর ও product suggestion ফেরত

export async function GET(request: NextRequest) {
  const conversationId = request.nextUrl.searchParams.get("conversationId");
  const visitorId = request.nextUrl.searchParams.get("visitorId");
  if (!conversationId) return NextResponse.json({ messages: [] });
  try {
    const conversation = await prisma.supportConversation.findUnique({
      where: { id: conversationId },
      include: { messages: { orderBy: { createdAt: "asc" } } },
    });
    if (!conversation) return NextResponse.json({ messages: [] });
    // অন্য visitor-এর chat যেন কেউ না দেখে
    if (visitorId && conversation.visitorId && conversation.visitorId !== visitorId) return NextResponse.json({ messages: [] });
    return NextResponse.json({ conversationId: conversation.id, language: conversation.language, messages: conversation.messages });
  } catch (error) {
    console.error("Help chat load error", error);
    return NextResponse.json({ messages: [], error: "Could not load history." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const message = typeof body.message === "string" ? body.message.trim() : "";
    const existingId = typeof body.conversationId === "string" ? body.conversationId : null;
    const visitorId = typeof body.visitorId === "string" ? body.visitorId.slice(0, 100) : null;
    if (!message) return NextResponse.json({ error: "Message is required." }, { status: 400 });
    if (message.length > 3000) return NextResponse.json({ error: "Message is too long (max 3000 characters)." }, { status: 400 });

    let conversation = existingId ? await prisma.supportConversation.findUnique({ where: { id: existingId } }) : null;
    if (conversation?.visitorId && visitorId && conversation.visitorId !== visitorId) conversation = null; // অন্যের chat-এ লেখা যাবে না
    if (!conversation) conversation = await prisma.supportConversation.create({ data: { visitorId, subject: message.slice(0, 70) } });

    const customerMessage = await prisma.supportMessage.create({ data: { conversationId: conversation.id, role: "user", content: message } });
    const previous = await prisma.supportMessage.findMany({ where: { conversationId: conversation.id }, orderBy: { createdAt: "asc" }, take: 20 });

    const reply = await generateViraReply(
      previous.slice(0, -1).map((m: { role: string; content: string }) => ({ role: m.role, content: m.content })), // শেষ message (এইটা) আলাদা পাঠাই
      message,
      (conversation.language as Lang) === "bn" ? "bn" : "en",
    );

    const assistantMessage = await prisma.supportMessage.create({ data: { conversationId: conversation.id, role: "assistant", content: reply.text } });
    if (conversation.language !== reply.language) {
      await prisma.supportConversation.update({ where: { id: conversation.id }, data: { language: reply.language } });
    }

    return NextResponse.json({
      conversationId: conversation.id,
      language: reply.language,
      suggestions: reply.suggestions,
      messages: [customerMessage, assistantMessage],
    });
  } catch (error) {
    console.error("Help chat error", error);
    return NextResponse.json({ error: "Could not save your message. Check the database connection and try again." }, { status: 500 });
  }
}
