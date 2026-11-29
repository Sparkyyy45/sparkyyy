import type { VocabItem } from './appwrite/server';
import { EXTRA_TRACK_PROMPTS } from './prompts-library';

export interface TrackPromptItem {
  id: string;
  category: string;
  topic: string;
  hint: string;
  framework?: 'STAR' | 'PREP' | 'PPF';
}

export interface TrackOption {
  id: string;
  label: string;
  shortLabel: string;
  desc: string;
  frameworkName: string;
  cues: string[];
  prompts: string[];
  detailedPrompts: TrackPromptItem[];
}

export const FRAMEWORK_DETAILS = {
  STAR: {
    name: 'STAR',
    title: 'Situation • Task • Action • Result',
    description: 'Gold standard for HR, behavioral, and leadership answers.',
    steps: [
      { label: 'Situation', time: '12s', tip: 'Set context briefly — who, when, what was at stake.' },
      { label: 'Task', time: '10s', tip: 'Define your exact responsibility.' },
      { label: 'Action', time: '25s', tip: 'What YOU specifically did (say "I", not "we").' },
      { label: 'Result', time: '13s', tip: 'Quantified metric or concrete lesson learned.' },
    ],
  },
  PREP: {
    name: 'PREP',
    title: 'Point • Reason • Example • Point',
    description: 'Sharp structure for MUN, GDs, system trade-offs, and persuasive takes.',
    steps: [
      { label: 'Point', time: '12s', tip: 'Open with your clear thesis in one crisp sentence.' },
      { label: 'Reason', time: '18s', tip: 'Explain why this holds under constraints.' },
      { label: 'Example', time: '20s', tip: 'Ground it in one concrete precedent or metric.' },
      { label: 'Point', time: '10s', tip: 'Restate your stance cleanly as the closing line.' },
    ],
  },
  PPF: {
    name: 'PPF',
    title: 'Past • Present • Future',
    description: 'Natural arc for introductions and career pitch stories.',
    steps: [
      { label: 'Past', time: '18s', tip: 'Your starting foundation and early builds.' },
      { label: 'Present', time: '24s', tip: 'What you are building and shipping right now.' },
      { label: 'Future', time: '18s', tip: 'How this role connects to your next leap.' },
    ],
  },
} as const;

export const MICRO_DRILLS = [
  {
    id: 'tactical_pause',
    title: '3s Tactical Pause',
    durationSeconds: 30,
    prompt: 'Why is a simpler architecture usually harder to govern across five autonomous squads?',
    hint: 'Deliver a crisp thesis, then hold 2 full seconds of deliberate silence before giving evidence.',
  },
  {
    id: 'zero_filler',
    title: 'Zero-Filler Sprint',
    durationSeconds: 30,
    prompt: 'Compare microservices vs a modular monolith for a 12-person startup.',
    hint: 'Replace every "um", "like", and "basically" with a silent micro-breath.',
  },
  {
    id: 'gaze_lock',
    title: 'Lens Gaze Lock',
    durationSeconds: 30,
    prompt: 'Deliver a 30-second intro spotlighting your sharpest project without glancing away.',
    hint: 'Keep your irises anchored cleanly on the camera dot above 80%.',
  },
  {
    id: 'star_speedrun',
    title: '45s STAR Speedrun',
    durationSeconds: 45,
    prompt: 'Walk through a high-severity bug you fixed under pressure from detection to prevention.',
    hint: 'Touch Situation, Task, Action, and Result cleanly before the countdown ends.',
  },
];

const BASE_TRACK_OPTIONS: TrackOption[] = [
  {
    id: 'hr',
    label: 'Placements & HR Interviews',
    shortLabel: 'HR & Behavioral',
    desc: 'STAR answers, Tell me about yourself, salary Q&A',
    frameworkName: 'STAR',
    cues: [
      'Situation · Set context in 10s',
      'Task · Name what was on the line',
      'Action · Use "I did", not "we did"',
      'Result · Quantify the outcome cleanly',
    ],
    prompts: [
      'Tell me about a time a project slipped because of a call you made — and how you recovered.',
      'Walk me through a disagreement with a senior teammate where you stood your ground.',
      'Why should we bet on you over candidates with two more years on paper?',
    ],
    detailedPrompts: [
      {
        id: 'hr-1',
        category: 'Failure & Ownership',
        topic: 'Tell me about a time a project slipped or broke because of a call you made — and how you recovered.',
        hint: 'Take 100% ownership without blame. Focus 60% of the time on recovery and safeguards.',
        framework: 'STAR',
      },
      {
        id: 'hr-2',
        category: 'Conflict & Persuasion',
        topic: 'Walk me through a time you strongly disagreed with a senior engineer or manager. How did you handle it?',
        hint: 'Lead with data and shared user goals rather than ego.',
        framework: 'STAR',
      },
      {
        id: 'hr-3',
        category: 'Value Proposition',
        topic: 'Why should we bet on you over candidates with higher grades or two more years on paper?',
        hint: 'Anchor on agency, shipping velocity, and real user impact.',
        framework: 'PREP',
      },
      {
        id: 'hr-4',
        category: 'Career Story',
        topic: 'Walk me through your background and where you want to create technical impact next.',
        hint: 'Use Past → Present → Future so it sounds intentional in 60s.',
        framework: 'PPF',
      },
      {
        id: 'hr-5',
        category: 'Ambiguity',
        topic: 'Tell me about a time you had to ship with incomplete requirements and a tight deadline.',
        hint: 'Show how you defined assumptions, aligned stakeholders, and de-risked delivery.',
        framework: 'STAR',
      },
      {
        id: 'hr-6',
        category: 'Strengths & Growth',
        topic: 'What is a piece of tough feedback you received recently, and what changed in your habits afterward?',
        hint: 'Pick real feedback (not a humblebrag) and show concrete behavioral proof.',
        framework: 'STAR',
      },
      {
        id: 'hr-7',
        category: 'Leadership',
        topic: 'Describe a moment you stepped up to unblock a stalled team even when it was not your job.',
        hint: 'Highlight initiative, communication, and measurable relief for the team.',
        framework: 'STAR',
      },
      {
        id: 'hr-8',
        category: 'Prioritization',
        topic: 'When everything feels urgent, how do you decide what gets delayed — give a real example.',
        hint: 'Name your decision criteria clearly and how you communicated the trade-off.',
        framework: 'PREP',
      },
    ],
  },
  {
    id: 'mun',
    label: 'Model UN & Debate',
    shortLabel: 'MUN & Debate',
    desc: 'Unmoderated caucuses, rebuttals, POIs on the spot',
    frameworkName: 'PREP',
    cues: [
      'Point · State your bloc thesis first',
      'Reason · Why this clause resolves the core tension',
      'Example · Anchor to a treaty or precedent',
      'Point · Close with a crisp call to vote',
    ],
    prompts: [
      'Should UN Security Council veto power be suspended on humanitarian resolutions?',
      'Defend sovereign data localization against cross-border digital trade agreements in 60s.',
      'Respond to a Point of Information accusing your bloc of prioritizing trade over human rights.',
    ],
    detailedPrompts: [
      {
        id: 'mun-1',
        category: 'Security Council',
        topic: 'Should UN Security Council veto power be suspended on verified humanitarian crises?',
        hint: 'Acknowledge realist geopolitical deterrence, then argue for targeted accountability.',
        framework: 'PREP',
      },
      {
        id: 'mun-2',
        category: 'Digital Sovereignty',
        topic: 'Defend sovereign data localization laws against frictionless cross-border trade rules.',
        hint: 'Balance citizen privacy safeguards against compute fragmentation.',
        framework: 'PREP',
      },
      {
        id: 'mun-3',
        category: 'POI Rebuttal',
        topic: 'Respond on the spot: Your bloc preaches green transition while blocking climate finance.',
        hint: 'Re-frame cleanly in 10s using historical emissions parity + actionable transition mechanism.',
        framework: 'PREP',
      },
      {
        id: 'mun-4',
        category: 'AI Governance',
        topic: 'Should autonomous lethal weapons be banned under a binding Geneva Protocol?',
        hint: 'Contrast accountability in human-in-the-loop systems with deterrence realities.',
        framework: 'PREP',
      },
      {
        id: 'mun-5',
        category: 'Global Health',
        topic: 'Defend or oppose mandatory patent waivers on life-saving vaccines during declared pandemics.',
        hint: 'Address both R&D incentives and equitable distribution timelines.',
        framework: 'PREP',
      },
      {
        id: 'mun-6',
        category: 'Refugee Policy',
        topic: 'How should transit nations and wealthy economies share responsibility for climate-displaced populations?',
        hint: 'Propose a concrete funding and quota mechanism rather than abstract sympathy.',
        framework: 'PREP',
      },
      {
        id: 'mun-7',
        category: 'Space Law',
        topic: 'Who should govern commercial asteroid mining and orbital debris liability?',
        hint: 'Reference the Outer Space Treaty and propose an enforceable compliance model.',
        framework: 'PREP',
      },
      {
        id: 'mun-8',
        category: 'Closing Speech',
        topic: 'Deliver a 60-second closing speech rallying undecided delegates to vote for your draft resolution.',
        hint: 'Summarize 2 compromises your bloc made and end with a crisp call to action.',
        framework: 'PPF',
      },
    ],
  },
  {
    id: 'tech',
    label: 'Tech & System Design',
    shortLabel: 'Tech & Systems',
    desc: 'Explaining trade-offs clearly without rambling',
    frameworkName: 'Tradeoff → Bottleneck → Choice',
    cues: [
      'Constraint · Clarify scale & latency target',
      'Tradeoff · Compare 2 real options',
      'Bottleneck · Name what breaks at 10× load',
      'Decision · Commit cleanly to one architecture',
    ],
    prompts: [
      'When would you pick Redis over Postgres, and what fails first if traffic spikes 20×?',
      'Explain API rate limiting to a non-technical VP of Product in under 60 seconds.',
      'Your checkout latency jumped from 180ms to 2.4s after a deploy. Walk me through your first 3 checks.',
    ],
    detailedPrompts: [
      {
        id: 'tech-1',
        category: 'Data Systems',
        topic: 'When would you choose Redis over Postgres, and what breaks first if traffic spikes 20×?',
        hint: 'Contrast ACID durability vs sub-millisecond in-memory counters and eviction risk.',
        framework: 'PREP',
      },
      {
        id: 'tech-2',
        category: 'Executive Translation',
        topic: 'Explain API rate limiting to a non-technical VP of Product in under 60 seconds.',
        hint: 'Use an everyday congestion analogy and connect straight to uptime and revenue.',
        framework: 'PREP',
      },
      {
        id: 'tech-3',
        category: 'Incident Triage',
        topic: 'Checkout p95 jumped from 180ms to 2.4s right after a release. Walk through your triage order.',
        hint: 'Order calmly: recent deploy diff & error logs → DB locks/queries → downstream dependencies.',
        framework: 'STAR',
      },
      {
        id: 'tech-4',
        category: 'Architecture',
        topic: 'Design a real-time notification system for 5M active users without overwhelming the database.',
        hint: 'Cover fan-out queues, WebSockets/SSE, backpressure, and retry dead-lettering.',
        framework: 'PREP',
      },
      {
        id: 'tech-5',
        category: 'Tech Debt',
        topic: 'Convince your PM to pause feature work for one sprint to pay down critical auth tech debt.',
        hint: 'Translate technical risk into user-facing outage cost and future velocity.',
        framework: 'PREP',
      },
      {
        id: 'tech-6',
        category: 'Security',
        topic: 'Explain why storing API keys in browser localStorage is dangerous to a junior teammate.',
        hint: 'Contrast XSS/extension access against HttpOnly encrypted server cookies.',
        framework: 'PREP',
      },
      {
        id: 'tech-7',
        category: 'Scaling',
        topic: 'Monolith vs microservices for a 10-engineer startup: where do you draw the boundary?',
        hint: 'Argue for modular monolith first and name the exact trigger to extract a service.',
        framework: 'PREP',
      },
      {
        id: 'tech-8',
        category: 'Postmortem',
        topic: 'Present a blameless postmortem for an outage caused by an unindexed migration.',
        hint: 'State root cause, blast radius, immediate fix, and systemic guardrail.',
        framework: 'STAR',
      },
    ],
  },
  {
    id: 'gd',
    label: 'Group Discussions (GD)',
    shortLabel: 'Group Discussion',
    desc: 'Entering cleanly and holding the room',
    frameworkName: 'Hook → 2 Pillars → Summary',
    cues: [
      'Entry · Earn the floor in 1 crisp sentence',
      'Pillar 1 · Economic or practical impact',
      'Pillar 2 · Human or second-order angle',
      'Summary · Bridge two views cleanly',
    ],
    prompts: [
      'Are AI coding copilots quietly weakening junior engineering fundamentals?',
      'Should gig-economy platforms be legally required to treat full-time riders as salaried staff?',
      'Is remote-first work hurting early-career mentorship more than it helps retention?',
    ],
    detailedPrompts: [
      {
        id: 'gd-1',
        category: 'AI & Talent',
        topic: 'Are AI coding copilots accelerating productivity or hollowing out junior engineering fundamentals?',
        hint: 'Take a nuanced side early, acknowledge the trade-off, and suggest how teams adapt reviews.',
        framework: 'PREP',
      },
      {
        id: 'gd-2',
        category: 'Platform Economy',
        topic: 'Should gig platforms be required to classify full-time couriers as salaried employees?',
        hint: 'Contrast unit economics and flexibility with baseline safety nets.',
        framework: 'PREP',
      },
      {
        id: 'gd-3',
        category: 'Future of Work',
        topic: 'Is remote-first work eroding early-career osmosis faster than tools can fix it?',
        hint: 'Bring a concrete example rather than repeating generic remote-work cliches.',
        framework: 'PREP',
      },
      {
        id: 'gd-4',
        category: 'Education',
        topic: 'Should universities replace traditional closed-book exams with open-AI oral defenses?',
        hint: 'Weigh authentic comprehension against grading scale and equity.',
        framework: 'PREP',
      },
      {
        id: 'gd-5',
        category: 'Social Media',
        topic: 'Should algorithmic feeds for users under 16 be banned by law?',
        hint: 'Separate chronological feeds from engagement-maximizing ranking.',
        framework: 'PREP',
      },
      {
        id: 'gd-6',
        category: 'Urban Policy',
        topic: 'Congestion pricing vs free public transit: which transforms a gridlocked city faster?',
        hint: 'Compare behavioral incentives, revenue loops, and commuter fairness.',
        framework: 'PREP',
      },
      {
        id: 'gd-7',
        category: 'Creator Economy',
        topic: 'Is short-form video ruining our capacity for deep reading, or simply changing how ideas spread?',
        hint: 'Use a balanced 2-pillar structure and land a memorable synthesis.',
        framework: 'PREP',
      },
      {
        id: 'gd-8',
        category: 'Ethics',
        topic: 'When a self-driving car faces an unavoidable collision, who should bear legal liability?',
        hint: 'Contrast manufacturer, software auditor, and fleet operator responsibility.',
        framework: 'PREP',
      },
    ],
  },
  {
    id: 'pitch',
    label: 'Founder & Startup Pitch',
    shortLabel: 'Founder Pitch',
    desc: '60-second hooks and sharp investor Q&A',
    frameworkName: 'Pain → Wedge → Proof',
    cues: [
      'Hook · Name the costly workflow broken today',
      'Wedge · Why your product wins before incumbents notice',
      'Traction · Anchor on real user pull',
      'Ask · End on why now matters',
    ],
    prompts: [
      'An incumbent already owns your buyer’s CRM. Why can’t they ship your feature next quarter?',
      'Pitch your product in 60 seconds as if your listener has only heard generic AI pitches all week.',
      'Why is this wedge a durable business rather than a nice-to-have feature?',
    ],
    detailedPrompts: [
      {
        id: 'pitch-1',
        category: 'Investor Defense',
        topic: 'An incumbent owns your buyer’s workflow. Why can’t they copy and crush you in six months?',
        hint: 'Focus on incentive misalignment, data flywheel, and workflow focus.',
        framework: 'PREP',
      },
      {
        id: 'pitch-2',
        category: '60s Elevator Hook',
        topic: 'Pitch what you are building in 60 seconds with zero buzzwords ("revolutionary", "AI-powered").',
        hint: 'Lead with who bleeds today, your crisp mechanism, and one real traction signal.',
        framework: 'PREP',
      },
      {
        id: 'pitch-3',
        category: 'Market Wedge',
        topic: 'Why is starting with this narrow niche better than launching broad on day one?',
        hint: 'Explain concentration of pain, word-of-mouth density, and expansion path.',
        framework: 'PREP',
      },
      {
        id: 'pitch-4',
        category: 'Distribution',
        topic: 'Paid ads are expensive in your category. How will you acquire your first 1,000 paying users?',
        hint: 'Detail one repeatable organic loop or partner channel with numbers.',
        framework: 'PREP',
      },
      {
        id: 'pitch-5',
        category: 'Pricing',
        topic: 'Why are users willing to pay monthly for this instead of using a free spreadsheet or ChatGPT?',
        hint: 'Highlight workflow integration, state persistence, and measurable time/risk saved.',
        framework: 'PREP',
      },
      {
        id: 'pitch-6',
        category: 'Founder-Market Fit',
        topic: 'Why are you and your team uniquely qualified to solve this problem right now?',
        hint: 'Connect your past obsession or domain scar tissue to present execution.',
        framework: 'PPF',
      },
      {
        id: 'pitch-7',
        category: 'Unit Economics',
        topic: 'Walk through your gross margin and how AI inference costs scale as usage triples.',
        hint: 'Show awareness of caching, model routing, and pricing tiers.',
        framework: 'PREP',
      },
      {
        id: 'pitch-8',
        category: 'Vision',
        topic: 'If everything goes right over the next 3 years, what does this company become?',
        hint: 'Paint a grounded category shift without sounding vague.',
        framework: 'PPF',
      },
    ],
  },
  {
    id: 'impromptu',
    label: 'Daily Fluency & Table Topics',
    shortLabel: 'Table Topics',
    desc: 'Speaking calmly whenever put on the spot',
    frameworkName: 'Bridge → Story → Takeaway',
    cues: [
      'Pause · Take 1 silent breath before word one',
      'Bridge · Connect the prompt to something concrete',
      'Story · Paint one real 15-second moment',
      'Takeaway · Land a 6-word closing line',
    ],
    prompts: [
      'Random prompt: COMPASS. Connect it to making an unpopular decision.',
      'Convince a skeptical room that structured boredom creates better ideas than hustle.',
      'What is one everyday skill you think schools teach completely backwards?',
    ],
    detailedPrompts: [
      {
        id: 'imp-1',
        category: 'Lateral Thinking',
        topic: 'Random prompt: COMPASS. Connect it to making an unpopular decision under pressure.',
        hint: 'Pick one crisp story within 8 seconds and land a memorable final sentence.',
        framework: 'PREP',
      },
      {
        id: 'imp-2',
        category: 'Lateral Debate',
        topic: 'Convince a skeptical room that structured boredom creates sharper breakthroughs than constant hustle.',
        hint: 'Contrast busyness vs creative incubation using one grounded example.',
        framework: 'PREP',
      },
      {
        id: 'imp-3',
        category: 'First Principles',
        topic: 'If you could delete one corporate buzzword from spoken English forever, which one and why?',
        hint: 'Be vivid, specific, and keep vocal energy expressive.',
        framework: 'PREP',
      },
      {
        id: 'imp-4',
        category: 'Storytelling',
        topic: 'Tell the story of a small kindness from a stranger that you still remember years later.',
        hint: 'Drop straight into the scene with sensory details rather than a long preamble.',
        framework: 'PPF',
      },
      {
        id: 'imp-5',
        category: 'Persuasion',
        topic: 'Convince a friend to take a 24-hour phone-free weekend without sounding preachy.',
        hint: 'Sell the feeling of mental space, not guilt about screen time.',
        framework: 'PREP',
      },
      {
        id: 'imp-6',
        category: 'Random Word',
        topic: 'Random prompt: ANCHOR. Speak for 60 seconds on what keeps you grounded during chaos.',
        hint: 'Pause 2 seconds before starting, then link the metaphor to one real habit.',
        framework: 'PREP',
      },
      {
        id: 'imp-7',
        category: 'Contrarian View',
        topic: 'What is a widely accepted piece of life advice that you think is actually terrible?',
        hint: 'State the cliche, explain where it backfires, and offer your sharper rule.',
        framework: 'PREP',
      },
      {
        id: 'imp-8',
        category: 'Toast & Tribute',
        topic: 'Give a 45-second impromptu toast celebrating a teammate or friend who just hit a milestone.',
        hint: 'Keep it warm, specific to one memory, and end on a crisp wish.',
        framework: 'PPF',
      },
    ],
  },
  {
    id: 'reviews',
    label: 'Movie, Novel & Book Reviews',
    shortLabel: 'Movie & Book Reviews',
    desc: 'Share your honest views on any movie, series, novel, or book — no preset topic required',
    frameworkName: 'PREP',
    cues: [
      'Hook · Name the movie or book & your verdict',
      'Core Take · What worked (story, craft, or idea)',
      'Critique · One honest flaw or nuance',
      'Who It’s For · Land a sharp final recommendation',
    ],
    prompts: [
      'Share your honest views on any movie, series, novel, or book you watched or read recently — what hooked you, what fell flat, and who should check it out.',
      'Pick a popular movie or bestselling book you think is overrated or underrated, and defend your take.',
      'Break down the most memorable scene, character arc, or chapter from a story you love — without spoiling the ending.',
    ],
    detailedPrompts: [
      {
        id: 'rev-open',
        category: 'Open Review · Any Title',
        topic: 'Share your honest views on any movie, series, novel, or book you watched or read recently — what hooked you, what fell flat, and who should check it out.',
        hint: 'No strict topic needed — pick any title you have in mind, state your verdict upfront, and back it up with one concrete scene or idea.',
        framework: 'PREP',
      },
      {
        id: 'rev-take',
        category: 'Hot Take & Critique',
        topic: 'Pick a popular movie or bestselling book you think is overrated or underrated, and defend your take.',
        hint: 'Acknowledge why most people feel the opposite, then explain the exact craft or pacing detail you noticed.',
        framework: 'PREP',
      },
      {
        id: 'rev-craft',
        category: 'Storytelling & Craft',
        topic: 'Break down the most memorable scene, character arc, or chapter from a story you love — without spoiling the ending.',
        hint: 'Focus on emotion, dialogue, or tension so a listener immediately wants to watch or read it.',
        framework: 'PREP',
      },
      {
        id: 'rev-nonfiction',
        category: 'Book Takeaway',
        topic: 'Summarize the single biggest idea from a non-fiction book you read and how you would apply it in real life.',
        hint: 'Skip the table of contents — lead with one actionable shift and a real example.',
        framework: 'PREP',
      },
      {
        id: 'rev-rewatch',
        category: 'Comfort Rewatch',
        topic: 'Which movie or novel do you keep returning to, and what new detail did you notice on your last revisit?',
        hint: 'Connect how your own perspective changed between the first time and now.',
        framework: 'PPF',
      },
      {
        id: 'rev-ending',
        category: 'Ending Debate',
        topic: 'Pick a movie or book with a divisive ending — did it earn that ending, or would you rewrite it?',
        hint: 'Defend your verdict using the themes set up in Act 1.',
        framework: 'PREP',
      },
      {
        id: 'rev-adaptation',
        category: 'Book vs Film',
        topic: 'Compare a novel and its movie adaptation: what did the screen version gain or lose?',
        hint: 'Focus on internal monologue vs visual pacing rather than listing missing scenes.',
        framework: 'PREP',
      },
      {
        id: 'rev-villain',
        category: 'Character Study',
        topic: 'Who is the most compelling antagonist or morally grey character you have seen or read recently?',
        hint: 'Explain what makes their motivation believable in 60 seconds.',
        framework: 'PREP',
      },
    ],
  },
];

export const TRACK_OPTIONS: TrackOption[] = BASE_TRACK_OPTIONS.map((track) => ({
  ...track,
  detailedPrompts: [...track.detailedPrompts, ...(EXTRA_TRACK_PROMPTS[track.id] || [])],
}));

export const STAGE_OPTIONS = [
  {
    id: 'freeze',
    title: 'I freeze when the mic or camera turns on',
    shortLabel: 'Calm Guided',
    captionMode: 'Full guided captions',
    desc: 'Start me with calm guided captions that gently fade later.',
    level: 1,
  },
  {
    id: 'nervous',
    title: 'Okay 1-on-1, nervous in front of rooms or cameras',
    shortLabel: 'Auto-Fade',
    captionMode: 'Guided auto-fade',
    desc: 'Focus on steady eye contact, slower pace, and vocal projection.',
    level: 2,
  },
  {
    id: 'polish',
    title: 'Comfortable talking, want sharper structure & vocabulary',
    shortLabel: 'Minimal Cues',
    captionMode: 'Minimal sharp cues',
    desc: 'Challenge me with tighter timers, fewer cues, and word upgrades.',
    level: 3,
  },
];

export const PROBLEM_OPTIONS = [
  { id: 'blanking', label: 'Mind goes blank mid-sentence', cue: 'Use your 2s silent bridge instead of rushing' },
  { id: 'fillers', label: 'Too many fillers (um, uh, basically)', cue: 'Replace "um / basically" with a crisp pause' },
  { id: 'fast', label: 'Speaking too fast when nervous', cue: 'Drop pace toward 135 WPM · breathe between points' },
  { id: 'eye_contact', label: 'Weak eye contact with the camera lens', cue: 'Hold gaze on the green camera dot' },
  { id: 'rambling', label: 'Rambling without a clean closing line', cue: 'Land your thesis sentence before timer hits zero' },
  { id: 'weak_vocab', label: 'Repeating simple words ("very good", "nice")', cue: 'Swap generic adjectives for precise verbs' },
  { id: 'slurring', label: 'Mumbling or swallowing word endings', cue: 'Finish hard T/D/K consonants clearly' },
];

export const CURATED_VOCAB: VocabItem[] = [
  {
    id: 'v1',
    weak: 'very good / huge impact',
    strong: 'pivotal / asymmetric',
    track: 'hr',
    example: '“Splitting the queue had an asymmetric impact on tail latency.”',
  },
  {
    id: 'v2',
    weak: 'basically / like / kind of',
    strong: 'in practice / specifically',
    track: 'tech',
    example: '“Specifically, Redis handles our ephemeral rate-limit counters.”',
  },
  {
    id: 'v3',
    weak: 'a lot of people think',
    strong: 'consensus assumes / data indicates',
    track: 'mun',
    example: '“While consensus assumes neutrality, historical precedent shows otherwise.”',
  },
  {
    id: 'v4',
    weak: 'I think maybe we should',
    strong: 'the strongest path is',
    track: 'gd',
    example: '“Building on that point, the strongest path is phased regulation.”',
  },
  {
    id: 'v5',
    weak: 'users really like it',
    strong: 'organic retention compounds',
    track: 'pitch',
    example: '“Once teams run three drills, organic weekly retention compounds.”',
  },
  {
    id: 'v6',
    weak: 'something bad happened',
    strong: 'a decisive bottleneck surfaced',
    track: 'impromptu',
    example: '“Halfway through the rollout, a decisive bottleneck surfaced in QA.”',
  },
  {
    id: 'v7',
    weak: 'help / make better',
    strong: 'accelerate / de-risk',
    track: 'hr',
    example: '“I introduced automated checks to de-risk Friday releases.”',
  },
  {
    id: 'v8',
    weak: 'hard to fix',
    strong: 'structurally constrained',
    track: 'tech',
    example: '“Single-region writes are structurally constrained by speed-of-light RTT.”',
  },
];

export interface RecommendationItem {
  id: string;
  kind: 'BOOK' | 'NOVEL' | 'MOVIE' | '5-MIN DRILL';
  title: string;
  creator: string;
  durationOrLength: string;
  tracks: string[];
  problems: string[];
  takeaway: string;
  actionTrack?: string;
}

export const RECOMMENDATIONS_DATA: RecommendationItem[] = [
  {
    id: 'rec-king-speech',
    kind: 'MOVIE',
    title: "The King's Speech",
    creator: 'Tom Hooper · 2010',
    durationOrLength: '118 min · Pacing & Breath',
    tracks: ['impromptu', 'hr', 'mun'],
    problems: ['fast', 'blanking', 'slurring'],
    takeaway: 'Notice how deliberately dropping speaking tempo by 15% immediately transforms nervousness into authority.',
    actionTrack: 'impromptu',
  },
  {
    id: 'rec-pyramid',
    kind: 'BOOK',
    title: 'The Pyramid Principle',
    creator: 'Barbara Minto',
    durationOrLength: 'Non-Fiction · Structure',
    tracks: ['tech', 'hr', 'pitch', 'gd'],
    problems: ['rambling', 'blanking'],
    takeaway: 'Put your governing conclusion first, then support it with 2–3 ordered pillars instead of thinking out loud.',
    actionTrack: 'tech',
  },
  {
    id: 'rec-1984',
    kind: 'NOVEL',
    title: '1984',
    creator: 'George Orwell',
    durationOrLength: 'Novel · Precision & Rhetoric',
    tracks: ['mun', 'gd', 'impromptu'],
    problems: ['weak_vocab', 'rambling'],
    takeaway: 'Sharpens your ear for loaded political euphemisms vs crisp, plain-spoken words that carry real weight.',
    actionTrack: 'mun',
  },
  {
    id: 'rec-12-angry-men',
    kind: 'MOVIE',
    title: '12 Angry Men',
    creator: 'Sidney Lumet · 1957',
    durationOrLength: '96 min · Persuasion',
    tracks: ['mun', 'gd', 'pitch'],
    problems: ['eye_contact', 'rambling'],
    takeaway: 'Juror #8 never raises his voice; he pauses, asks one pointed question, and holds calm eye contact.',
    actionTrack: 'mun',
  },
  {
    id: 'rec-storyworthy',
    kind: 'BOOK',
    title: 'Storyworthy',
    creator: 'Matthew Dicks',
    durationOrLength: 'Non-Fiction · Storytelling',
    tracks: ['hr', 'pitch', 'impromptu'],
    problems: ['weak_vocab', 'rambling'],
    takeaway: 'Anchor abstract claims inside one concrete 5-second moment of transformation so listeners remember you.',
    actionTrack: 'hr',
  },
  {
    id: 'rec-social-network',
    kind: 'MOVIE',
    title: 'The Social Network',
    creator: 'David Fincher · Aaron Sorkin',
    durationOrLength: '120 min · Verbal Precision',
    tracks: ['tech', 'pitch', 'gd'],
    problems: ['blanking', 'fillers'],
    takeaway: 'Masterclass in zero-filler rebuttals and landing sharp thesis sentences cleanly during adversarial cross-questioning.',
    actionTrack: 'pitch',
  },
  {
    id: 'rec-mockingbird',
    kind: 'NOVEL',
    title: 'To Kill a Mockingbird',
    creator: 'Harper Lee',
    durationOrLength: 'Novel · Courtroom Argument',
    tracks: ['mun', 'gd', 'impromptu'],
    problems: ['fast', 'rambling'],
    takeaway: 'Atticus Finch’s closing argument demonstrates how calm restraint and moral clarity out-persuade volume.',
    actionTrack: 'mun',
  },
  {
    id: 'rec-thanks-arguing',
    kind: 'BOOK',
    title: 'Thank You for Arguing',
    creator: 'Jay Heinrichs',
    durationOrLength: 'Non-Fiction · Rhetoric',
    tracks: ['mun', 'gd', 'pitch'],
    problems: ['weak_vocab', 'rambling'],
    takeaway: 'Practical playbook of classical ethos, pathos, logos, and reframing hostile questions without defensiveness.',
    actionTrack: 'gd',
  },
  {
    id: 'rec-remains-day',
    kind: 'NOVEL',
    title: 'The Remains of the Day',
    creator: 'Kazuo Ishiguro',
    durationOrLength: 'Novel · Tone & Subtext',
    tracks: ['hr', 'impromptu'],
    problems: ['slurring', 'weak_vocab'],
    takeaway: 'Elevates formal register, measured cadence, and the quiet power of understatement in tense rooms.',
    actionTrack: 'hr',
  },
  {
    id: 'rec-moneyball',
    kind: 'MOVIE',
    title: 'Moneyball',
    creator: 'Bennett Miller · 2011',
    durationOrLength: '133 min · Data Conviction',
    tracks: ['pitch', 'tech', 'hr'],
    problems: ['blanking', 'fillers'],
    takeaway: 'Watch how Billy Beane replaces empty intuition in noisy rooms with crisp one-line metrics.',
    actionTrack: 'pitch',
  },
  {
    id: 'rec-never-split',
    kind: 'BOOK',
    title: 'Never Split the Difference',
    creator: 'Chris Voss',
    durationOrLength: 'Non-Fiction · Negotiation',
    tracks: ['hr', 'pitch', 'mun'],
    problems: ['fast', 'blanking'],
    takeaway: 'Use tactical empathy, calibrated "How" questions, and downward-inflected pauses under salary or deal pressure.',
    actionTrack: 'hr',
  },
  {
    id: 'rec-great-debaters',
    kind: 'MOVIE',
    title: 'The Great Debaters',
    creator: 'Denzel Washington · 2007',
    durationOrLength: '126 min · Rhetoric & Rhythm',
    tracks: ['mun', 'gd', 'impromptu'],
    problems: ['slurring', 'weak_vocab'],
    takeaway: 'Learn how vocal cadence, consonant crispness, and historical rhythm command attention in large rooms.',
    actionTrack: 'mun',
  },
  {
    id: 'rec-brave-new-world',
    kind: 'NOVEL',
    title: 'Brave New World',
    creator: 'Aldous Huxley',
    durationOrLength: 'Novel · Tech & Society',
    tracks: ['gd', 'mun', 'pitch'],
    problems: ['weak_vocab', 'rambling'],
    takeaway: 'Gives you rich philosophical vocabulary for modern AI ethics, attention, and platform-economy debates.',
    actionTrack: 'gd',
  },
  {
    id: 'rec-made-to-stick',
    kind: 'BOOK',
    title: 'Made to Stick',
    creator: 'Chip & Dan Heath',
    durationOrLength: 'Non-Fiction · Memorable Ideas',
    tracks: ['pitch', 'tech', 'gd'],
    problems: ['rambling', 'weak_vocab'],
    takeaway: 'Apply the SUCCESs checklist (Simple, Unexpected, Concrete, Credible) so your 60-second ideas actually stick.',
    actionTrack: 'pitch',
  },
  {
    id: 'rec-good-will-hunting',
    kind: 'MOVIE',
    title: 'Good Will Hunting',
    creator: 'Gus Van Sant · 1997',
    durationOrLength: '126 min · Authentic Presence',
    tracks: ['hr', 'impromptu'],
    problems: ['eye_contact', 'fast'],
    takeaway: 'Observe how genuine emotional honesty in the park bench scene hits harder than rehearsed cleverness.',
    actionTrack: 'impromptu',
  },
  {
    id: 'rec-animal-farm',
    kind: 'NOVEL',
    title: 'Animal Farm',
    creator: 'George Orwell',
    durationOrLength: 'Novella · Allegory & Clarity',
    tracks: ['mun', 'impromptu', 'pitch'],
    problems: ['rambling', 'weak_vocab'],
    takeaway: 'Teaches radical simplicity — stripping complex political dynamics down to crystal-clear parables.',
    actionTrack: 'impromptu',
  },
  {
    id: 'rec-a-few-good-men',
    kind: 'MOVIE',
    title: 'A Few Good Men',
    creator: 'Rob Reiner · 1992',
    durationOrLength: '138 min · Cross-Exam',
    tracks: ['mun', 'gd'],
    problems: ['blanking', 'fillers'],
    takeaway: 'Study courtroom sequencing: stacking small undisputed admissions before asking the decisive closing question.',
    actionTrack: 'mun',
  },
  {
    id: 'rec-talk-like-ted',
    kind: 'BOOK',
    title: 'Talk Like TED',
    creator: 'Carmine Gallo',
    durationOrLength: 'Non-Fiction · Public Speaking',
    tracks: ['pitch', 'impromptu', 'tech'],
    problems: ['fast', 'eye_contact'],
    takeaway: 'Practical guardrails like the Rule of Three and 18-minute pacing benchmarks for crisp technical storytelling.',
    actionTrack: 'tech',
  },
  {
    id: 'rec-pause-drill',
    kind: '5-MIN DRILL',
    title: 'Zero-Filler 60s Silent-Bridge Drill',
    creator: 'Sparkyyy Daily Lab',
    durationOrLength: '5 min drill',
    tracks: ['hr', 'tech', 'gd', 'impromptu'],
    problems: ['fillers', 'fast', 'blanking'],
    takeaway: 'Whenever your brain searches for the next clause, hold complete silence for 1.5 seconds instead of saying "uh".',
    actionTrack: 'hr',
  },
  {
    id: 'rec-pitch-hook',
    kind: '5-MIN DRILL',
    title: '12-Word Thesis First Challenge',
    creator: 'Sparkyyy Daily Lab',
    durationOrLength: '4 min drill',
    tracks: ['pitch', 'tech', 'mun'],
    problems: ['rambling', 'weak_vocab'],
    takeaway: 'Open every 60-second answer with a headline under 12 words before explaining background details.',
    actionTrack: 'pitch',
  },
  {
    id: 'rec-erin-brockovich',
    kind: 'MOVIE',
    title: 'Erin Brockovich',
    creator: 'Steven Soderbergh · 2000',
    durationOrLength: '131 min · Conviction',
    tracks: ['hr', 'pitch', 'gd'],
    problems: ['blanking', 'weak_vocab'],
    takeaway: 'Shows how commanding command of specific facts beats polished corporate posturing in boardroom disputes.',
    actionTrack: 'gd',
  },
  {
    id: 'rec-spotlight',
    kind: 'MOVIE',
    title: 'Spotlight',
    creator: 'Tom McCarthy · 2015',
    durationOrLength: '129 min · Questioning',
    tracks: ['hr', 'mun', 'tech'],
    problems: ['rambling', 'fillers'],
    takeaway: 'Models calm investigative listening — asking one short open-ended question instead of filling silence.',
    actionTrack: 'hr',
  },
  {
    id: 'rec-crime-punishment',
    kind: 'NOVEL',
    title: 'Crime and Punishment',
    creator: 'Fyodor Dostoevsky',
    durationOrLength: 'Novel · Psychological Stakes',
    tracks: ['mun', 'impromptu'],
    problems: ['weak_vocab', 'fast'],
    takeaway: 'Deepens your grasp of internal conflict, motive, and razor-sharp verbal duels between Porfiry and Raskolnikov.',
    actionTrack: 'mun',
  },
  {
    id: 'rec-fahrenheit-451',
    kind: 'NOVEL',
    title: 'Fahrenheit 451',
    creator: 'Ray Bradbury',
    durationOrLength: 'Novel · Vivid Imagery',
    tracks: ['impromptu', 'pitch', 'gd'],
    problems: ['weak_vocab', 'rambling'],
    takeaway: 'Trains tactile metaphor and sensory storytelling so technical or abstract talks feel unforgettable.',
    actionTrack: 'impromptu',
  },
  {
    id: 'rec-thinking-fast',
    kind: 'BOOK',
    title: 'Thinking, Fast and Slow',
    creator: 'Daniel Kahneman',
    durationOrLength: 'Non-Fiction · Framing',
    tracks: ['pitch', 'gd', 'tech'],
    problems: ['rambling', 'blanking'],
    takeaway: 'Teaches cognitive framing — why how you sequence two choices shapes audience buy-in before facts even land.',
    actionTrack: 'pitch',
  },
  {
    id: 'rec-elements-style',
    kind: 'BOOK',
    title: 'The Elements of Style',
    creator: 'William Strunk & E.B. White',
    durationOrLength: 'Classic · Clean Brevity',
    tracks: ['tech', 'hr', 'impromptu'],
    problems: ['rambling', 'fillers', 'weak_vocab'],
    takeaway: 'Omit needless words: trains your instinct to swap limp qualifiers ("very", "somewhat") for concrete verbs.',
    actionTrack: 'tech',
  },
  {
    id: 'rec-whiplash',
    kind: 'MOVIE',
    title: 'Inside Job (2010)',
    creator: 'Charles Ferguson · Documentary',
    durationOrLength: '108 min · Accountability Q&A',
    tracks: ['mun', 'tech', 'pitch'],
    problems: ['fillers', 'blanking'],
    takeaway: 'Demonstrates calm factual follow-ups when interviewees try to pivot away from direct metrics.',
    actionTrack: 'mun',
  },
  {
    id: 'rec-star-60-drill',
    kind: '5-MIN DRILL',
    title: 'Zero-Jargon VP Translation Sprint',
    creator: 'Sparkyyy Daily Lab',
    durationOrLength: '5 min drill',
    tracks: ['tech', 'hr', 'pitch'],
    problems: ['rambling', 'weak_vocab'],
    takeaway: 'Explain one complex system failure using zero acronyms in 45 seconds without losing accuracy.',
    actionTrack: 'tech',
  },
];

/**
 * Picks 4 fresh daily recommendations (1 Movie, 1 Novel, 1 Book, 1 Drill)
 * rotated deterministically by calendar date + matched to user's calibrated tracks.
 */
export function getDailyRecommendations(
  userTracks: string[],
  userProblems: string[],
  date: Date = new Date()
): { dateKey: string; items: RecommendationItem[] } {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const dateKey = `${year}-${month}-${day}`;
  const daySeed = Math.floor(
    Date.UTC(year, date.getMonth(), date.getDate()) / (1000 * 60 * 60 * 24)
  );

  const kinds: RecommendationItem['kind'][] = ['MOVIE', 'NOVEL', 'BOOK', '5-MIN DRILL'];
  const items: RecommendationItem[] = [];

  for (const kind of kinds) {
    const pool = RECOMMENDATIONS_DATA.filter((r) => r.kind === kind).sort((a, b) => {
      const scoreA =
        a.tracks.filter((t) => userTracks.includes(t)).length * 2 +
        a.problems.filter((p) => userProblems.includes(p)).length;
      const scoreB =
        b.tracks.filter((t) => userTracks.includes(t)).length * 2 +
        b.problems.filter((p) => userProblems.includes(p)).length;
      return scoreB - scoreA;
    });
    if (pool.length > 0) {
      items.push(pool[daySeed % pool.length]);
    }
  }

  return { dateKey, items };
}
