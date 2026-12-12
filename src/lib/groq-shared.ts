export const GROQ_KEY_HEADER = 'x-groq-key';
export const GROQ_BROWSER_KEY_STORAGE = 'sparkyyy_groq_key';

export function isValidGroqKeyFormat(apiKey: string): boolean {
  const trimmed = apiKey.trim();
  return trimmed.startsWith('gsk_') && trimmed.length >= 20 && trimmed.length <= 200;
}
