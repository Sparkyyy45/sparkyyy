export interface LanguageConfig {
  code: string;
  name: string;
  nativeName: string;
  whisperCode: string;
  fillers: string[];
}

export const SUPPORTED_LANGUAGES: LanguageConfig[] = [
  {
    code: 'en-IN',
    name: 'English (India)',
    nativeName: 'Indian English',
    whisperCode: 'en',
    fillers: ['um', 'uh', 'like', 'you know', 'actually', 'basically', 'matlab', 'na', 'literally', 'sort of', 'kind of'],
  },
  {
    code: 'en-US',
    name: 'English (US)',
    nativeName: 'American English',
    whisperCode: 'en',
    fillers: ['um', 'uh', 'like', 'you know', 'actually', 'basically', 'literally', 'sort of', 'kind of', 'i mean'],
  },
  {
    code: 'en-GB',
    name: 'English (UK)',
    nativeName: 'British English',
    whisperCode: 'en',
    fillers: ['um', 'uh', 'like', 'you know', 'actually', 'basically', 'right', 'sort of', 'kind of'],
  },
  {
    code: 'hi-IN',
    name: 'Hindi',
    nativeName: 'हिन्दी',
    whisperCode: 'hi',
    fillers: ['matlab', 'jaise', 'jaise ki', 'samjho', 'mtlb', 'toh', 'uh', 'um', 'haan', 'na', 'arre', 'vahi'],
  },
];

export function getLanguageConfig(code: string): LanguageConfig {
  return SUPPORTED_LANGUAGES.find((l) => l.code.toLowerCase() === code.toLowerCase()) || SUPPORTED_LANGUAGES[0];
}

export function getFillersForLanguage(code: string): string[] {
  return getLanguageConfig(code).fillers;
}
