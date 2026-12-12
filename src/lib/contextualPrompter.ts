import { groqApiHeaders } from '@/lib/groq-client';

export interface ContextualNudge {
  directive: string;
  suggestedWords: string;
  type: 'prompt' | 'corrective' | 'positive';
}

let lastApiCallTimestamp = 0;

export function buildInstantContextualNudge(
  topicPrompt: string,
  elapsedSeconds: number,
  trigger: 'stall' | 'repetition' | 'milestone'
): ContextualNudge {
  const cleanTopic = (topicPrompt || '').trim();
  const lowerTopic = cleanTopic.toLowerCase();

  const topicTokens = cleanTopic
    .replace(/[?,.:;!'"()]/g, '')
    .split(/\s+/)
    .filter(
      (w) =>
        w.length > 3 &&
        !['what', 'when', 'where', 'which', 'your', 'about', 'have', 'with', 'from', 'that', 'this', 'tell'].includes(
          w.toLowerCase()
        )
    );

  const primarySubject = topicTokens.slice(0, 2).join(' ') || 'the core objective';
  const secondaryEntity = topicTokens.length > 2 ? topicTokens.slice(2, 4).join(' ') : primarySubject;

  if (trigger === 'repetition') {
    return {
      directive: 'Break verbal loop & pivot to concrete evidence',
      suggestedWords: `Say: "Specifically, the decisive factor around ${primarySubject} was measurable outcome..."`,
      type: 'prompt',
    };
  }

  if (trigger === 'stall') {
    if (lowerTopic.includes('redis') || lowerTopic.includes('postgres') || lowerTopic.includes('database')) {
      return {
        directive: 'Contrast architectural trade-offs',
        suggestedWords:
          'Say: "We chose relational guarantees for durability while keeping hot counters in low-latency memory..."',
        type: 'prompt',
      };
    }
    if (lowerTopic.includes('disagree') || lowerTopic.includes('conflict')) {
      return {
        directive: 'Cite objective metrics & alignment',
        suggestedWords:
          'Say: "To resolve the disagreement without ego, I benchmarked both options against latency and cost..."',
        type: 'prompt',
      };
    }
    if (lowerTopic.includes('fail') || lowerTopic.includes('slipped')) {
      return {
        directive: 'Own root cause & safeguard added',
        suggestedWords:
          'Say: "I owned the root cause immediately and put automated regression checks in place..."',
        type: 'prompt',
      };
    }
    return {
      directive: `Advance to your core example on ${primarySubject}`,
      suggestedWords: `Say: "One concrete example that makes ${primarySubject} clear in practice is..."`,
      type: 'prompt',
    };
  }

  if (elapsedSeconds < 18) {
    return {
      directive: `Open with your direct stance on ${primarySubject}`,
      suggestedWords: `Say: "My core stance on ${primarySubject} comes down to two clear points..."`,
      type: 'prompt',
    };
  }

  if (elapsedSeconds < 40) {
    return {
      directive: `Give concrete proof around ${secondaryEntity}`,
      suggestedWords: `Say: "In practice, looking closely at ${secondaryEntity} shows why that trade-off pays off..."`,
      type: 'prompt',
    };
  }

  return {
    directive: 'Land your crisp closing sentence',
    suggestedWords: `Say: "That is why getting ${primarySubject} right changes the long-term outcome."`,
    type: 'prompt',
  };
}

export async function fetchLiveAiNudge(
  topicPrompt: string,
  spokenText: string,
  elapsedSeconds: number,
  trigger: 'stall' | 'repetition' | 'milestone',
  mode: string,
  allowServerGroq: boolean = false
): Promise<ContextualNudge | null> {
  if (typeof window === 'undefined') return null;
  if (!allowServerGroq) return null;

  const now = Date.now();
  if (now - lastApiCallTimestamp < 3200) return null;
  lastApiCallTimestamp = now;

  try {
    const res = await fetch('/api/live-nudge', {
      method: 'POST',
      credentials: 'same-origin',
      headers: await groqApiHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        topic: topicPrompt,
        spoken_text: spokenText,
        elapsed_seconds: elapsedSeconds,
        trigger,
        mode,
      }),
    });

    if (!res.ok) return null;
    const data = await res.json();
    if (data?.directive && data?.suggested_words) {
      return {
        directive: data.directive,
        suggestedWords: `Say: "${String(data.suggested_words).replace(/^say:?\s*"?/i, '').replace(/"?$/i, '')}"`,
        type: 'prompt',
      };
    }
  } catch {
    // Non-blocking fallback
  }
  return null;
}
