// Safety patterns for harmful content detection
const SAFETY_PATTERNS = [
  /\bkill (myself|my self)\b/i,
  /\bsuicide\b/i,
  /\bself[- ]?harm\b/i,
  /\bhurt(ing)? myself\b/i,
  /\bend (it|my life) all?\b/i,
  /\bi want to die\b/i,
  /\bcut(ting)? myself\b/i,
  /\bcommit suicide\b/i,
  /\bnot worth living\b/i,
  /\bbetter off dead\b/i,
];

export const SUPPORT_RESOURCES = {
  message:
    "It sounds like you might be going through something really heavy. You don't have to face this alone — please consider reaching out to a trained listener.",
  link: "https://findahelpline.com/",
  linkLabel: "Find a free, confidential helpline (worldwide)",
};

export function detectHarmfulContent(text: string): boolean {
  return SAFETY_PATTERNS.some((pattern) => pattern.test(text));
}

export interface SafetyCheckResult {
  isHarmful: boolean;
  warning?: string;
  link?: string;
  linkLabel?: string;
}

export function checkMessageSafety(text: string): SafetyCheckResult {
  if (detectHarmfulContent(text)) {
    return {
      isHarmful: true,
      warning: SUPPORT_RESOURCES.message,
      link: SUPPORT_RESOURCES.link,
      linkLabel: SUPPORT_RESOURCES.linkLabel,
    };
  }
  return { isHarmful: false };
}
