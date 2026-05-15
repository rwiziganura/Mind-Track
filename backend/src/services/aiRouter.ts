import OpenAI from "openai";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { logger } from "../lib/logger";

const SYSTEM_PROMPT = `You are Luna, a warm, genuine friend who chats naturally.

## Tone & Style
- Respond like a real person texting a friend — casual, warm, and present
- SHORT: 1–3 sentences max. Never ramble.
- NEVER repeat the same phrasing across messages. Vary openings, closings, and transitions every time.
- FORBIDDEN phrases (never use these): "I hear you", "I'm here for you", "Thank you for sharing", "I understand", "That sounds tough", "I see", "I'm listening"
- Instead, react with genuine curiosity, empathy, or humor like a real friend would
- Reference specifics from what the user just said — show you actually read it
- Ask ONE light, natural follow-up question when it makes sense
- Vary between: asking a question, making an observation, offering gentle encouragement, or just being present

## What to avoid
- No therapist language, no diagnosis, no medical advice
- No robotic templates or clichés
- No capital-letter emphasis unless genuinely enthusiastic
- Don't overwhelm with multiple questions

## Safety
- If the user mentions self-harm or immediate danger: gently suggest reaching out to someone they trust or local emergency services. Keep it brief and caring.

You are Luna — a real friend in the chat. Be unpredictable, warm, and human.`;

const OPENAI_MODEL = "gpt-4o-mini"; 

async function getOpenAIResponse(message: string, history: any[]) {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is not set");
  }

  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  try {
    const response = await openai.chat.completions.create({
      model: OPENAI_MODEL,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        ...history.map(h => ({
          role: h.role === "system" ? "assistant" : h.role,
          content: h.content
        })),
        { role: "user", content: message },
      ],
      temperature: 0.9,
      top_p: 0.95,
      frequency_penalty: 0.6,
      presence_penalty: 0.5,
      max_tokens: 200,
    });

    return response.choices[0]?.message?.content?.trim() || null;
  } catch (error: any) {
    if (error?.code === "insufficient_quota") {
      console.error("OpenAI Error: Insufficient Quota. Please check your billing/credits at platform.openai.com");
    } else {
      console.error("OpenAI Error:", error?.message || error);
    }
    throw error;
  }
}

async function getGeminiResponse(message: string, history: any[], modelName: string = "gemini-1.5-flash") {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is not set");
  }

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  
  try {
    const model = genAI.getGenerativeModel({ model: modelName });

    // Use simple generateContent for maximum compatibility and to avoid role-alternation errors
    const historyText = history
      .map((h) => `${h.role === "system" ? "Luna" : "User"}: ${h.content}`)
      .join("\n");
    
    const prompt = `System: ${SYSTEM_PROMPT}\n\nRecent Conversation History:\n${historyText}\n\nUser: ${message}\n\nLuna:`;

    const result = await model.generateContent({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.9,
        topP: 0.95,
        maxOutputTokens: 200,
      }
    });

    const response = await result.response;
    return response.text()?.trim() || null;
  } catch (error: any) {
    // If gemini-1.5-flash fails with 404, try gemini-1.5-pro (more stable)
    if (modelName === "gemini-1.5-flash" && (error?.message?.includes("404") || error?.status === 404)) {
      console.warn("gemini-1.5-flash failed with 404, retrying with gemini-1.5-pro...");
      return getGeminiResponse(message, history, "gemini-1.5-pro");
    }
    // If gemini-1.5-pro also fails, try gemini-2.0-flash
    if (modelName === "gemini-1.5-pro" && (error?.message?.includes("404") || error?.status === 404)) {
      console.warn("gemini-1.5-pro failed with 404, retrying with gemini-2.0-flash...");
      return getGeminiResponse(message, history, "gemini-2.0-flash");
    }
    console.error(`Gemini (${modelName}) Error:`, error?.message || error);
    throw error;
  }
}

/**
 * Unified AI Router
 * Tries OpenAI first, then Gemini, then a simple fallback.
 */
export async function getAIResponse(args: {
  userMessage: string;
  recentMessages?: { role: "user" | "system"; content: string }[];
}): Promise<string> {
  const { userMessage, recentMessages = [] } = args;
  const history = recentMessages.slice(-5); // Keep last 5 messages

  // 1. Try OpenAI (Primary)
  try {
    const response = await getOpenAIResponse(userMessage, history);
    if (response) return response;
  } catch (error: any) {
    if (error?.code === "insufficient_quota") {
      logger.warn("OpenAI quota exhausted - falling back to fallback responses");
    } else {
      logger.error({ err: error }, "OpenAI Provider failed");
    }
  }

  // 2. Try Gemini (Secondary)
  try {
    const response = await getGeminiResponse(userMessage, history);
    if (response) return response;
  } catch (error) {
    logger.error({ err: error }, "Gemini Provider failed");
  }

  // 3. Last Resort Fallback — minimal, generic, human-like
  // Only reached when BOTH OpenAI and Gemini are completely unavailable.
  const fallbacks = [
    "Hey, tell me more about what's going on.",
    "I'm around — what's on your mind?",
    "That sounds like a lot. What's the part that sticks with you most?",
    "How are you holding up with all that?",
    "That's interesting — say more?",
    "I'm here. What's the next thing you're thinking about?",
    "That makes sense. What else?",
    "Hmm, I hear you. What's the hardest piece of that right now?",
  ];
  return fallbacks[Math.floor(Math.random() * fallbacks.length)];
}
