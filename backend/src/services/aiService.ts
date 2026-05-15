import OpenAI from "openai";
import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";
import { logger } from "../lib/logger";

const systemPrompt =
  "You are Luna, a friendly and supportive AI assistant. " +
  "Speak naturally like a human. " +
  "Keep responses short (1–3 sentences). " +
  "Do not repeat yourself. Do not sound robotic. " +
  "Be warm, calm, and understanding. " +
  "Do not give medical advice or act like a therapist. " +
  "If the user expresses intent to self-harm or immediate danger, encourage immediate help and reaching out to local emergency services or a trusted person.";

function canUseOpenAI() {
  return Boolean(process.env.OPENAI_API_KEY);
}

function shouldUseAI(message: string) {
  // If a key is configured, use AI for any real user message.
  // (Fallback still exists for offline / errors.)
  return message.trim().length > 0;
}

export async function getAIResponse(args: {
  userMessage: string;
  recentMessages?: { role: "user" | "system"; content: string }[];
}): Promise<string | null> {
  if (!args.userMessage || args.userMessage.trim() === "") return null;
  if (!canUseOpenAI()) {
    logger.warn("OPENAI_API_KEY not set; using fallback responses.");
    return null;
  }
  if (!shouldUseAI(args.userMessage)) return null;

  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  const messages: ChatCompletionMessageParam[] = [
    { role: "system", content: systemPrompt },
  ];

  const recent = (args.recentMessages ?? [])
    .filter((m) => m.content && m.content.trim().length > 0)
    .slice(-5);

  for (const m of recent) {
    messages.push({ role: m.role, content: m.content });
  }
  messages.push({ role: "user", content: args.userMessage });

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4.1-mini",
      messages,
      temperature: 0.7,
      presence_penalty: 0.4,
      frequency_penalty: 0.3,
    });

    const content = response.choices?.[0]?.message?.content ?? null;
    const trimmed = content?.trim() ?? "";
    if (!trimmed) return null;

    const lastAssistant = [...recent]
      .reverse()
      .find((m) => m.role === "system")?.content?.trim();

    if (lastAssistant && trimmed === lastAssistant) {
      const retry = await openai.chat.completions.create({
        model: "gpt-4.1-mini",
        messages: [
          { role: "system", content: systemPrompt },
          ...messages.slice(1),
          {
            role: "system",
            content:
              "Your last reply was too similar to your previous one. Reply again with different wording and a slightly different angle. Keep it 1–3 sentences.",
          },
        ],
        temperature: 0.9,
      });
      const retryText = retry.choices?.[0]?.message?.content?.trim();
      return retryText && retryText.length > 0 ? retryText : trimmed;
    }

    return trimmed;
  } catch (error) {
    logger.error({ err: error }, "OpenAI chat completion failed");
    return null;
  }
}

