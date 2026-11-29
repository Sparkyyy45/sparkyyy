'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { RefreshCw, Eye, Wind, Mic, Sparkles, BookOpen, Film, Check, ArrowRight } from 'lucide-react';
import SparkyyyMascot from './SparkyyyMascot';

const TRACK_CURRICULUM = [
  {
    id: 'mun',
    label: 'MUN & Geopolitics',
    prompt: '“Should UN Security Council veto power be abolished for humanitarian crises?”',
    framework: 'PREP · Point → Reason → Example → Point',
    skills: [
      'Opening with a crisp diplomatic stance',
      'Citing concrete treaty or historical precedent',
      'Holding eye contact under rebuttal pressure',
      'Replacing hedging ("maybe", "kind of") with precision',
    ],
    media: {
      book: 'Prisoners of Geography — Tim Marshall',
      movie: '12 Angry Men (Persuasion under pushback)',
    },
  },
  {
    id: 'hr',
    label: 'HR & Behavioral',
    prompt: '“Tell me about a time a project failed because of a decision you made.”',
    framework: 'STAR · Situation → Task → Action → Result',
    skills: [
      'Setting context in under 12 seconds',
      'Owning the mistake without rambling',
      'Quantifying the lesson and outcome',
      'Steady 135–150 WPM calm vocal pace',
    ],
    media: {
      book: 'Storyworthy — Matthew Dicks',
      movie: 'The Pursuit of Happyness (Composure under stakes)',
    },
  },
  {
    id: 'tech',
    label: 'Tech Interviews',
    prompt: '“When would you choose Redis over Postgres, and what breaks if you get it wrong?”',
    framework: 'Tradeoff → Bottleneck → Concrete Choice',
    skills: [
      'Explaining architecture without jargon soup',
      'Pausing 2 seconds before answering hard follow-ups',
      'Clear consonant articulation on technical terms',
      'Zero "uhh / basically" filler loops',
    ],
    media: {
      book: 'Designing Data-Intensive Applications (Clarity model)',
      movie: 'The Social Network (Rapid technical defense)',
    },
  },
  {
    id: 'gd',
    label: 'Group Discussion',
    prompt: '“Should open-weights frontier AI models be regulated like dual-use tech?”',
    framework: 'Hook → 2 Pillars → Clean Summary',
    skills: [
      'Entering a crowded GD in the first 15 seconds',
      'Projecting volume calmly without shouting',
      'Bridging back to your core thesis',
      'Summarizing the room in 20 seconds',
    ],
    media: {
      book: 'Made to Stick — Chip & Dan Heath',
      movie: 'The Great Debaters (Rhetorical rhythm)',
    },
  },
  {
    id: 'impromptu',
    label: 'Table Topics',
    prompt: '“Random word: COMPASS. Connect it to leadership in 60 seconds.”',
    framework: 'Bridge → Story → Takeaway',
    skills: [
      'Thinking laterally with zero prep time',
      'Using a 3-second silent bridge instead of "um"',
      'Eliminating weak adjectives ("very", "good")',
      'Landing a memorable closing sentence',
    ],
    media: {
      book: 'Speak With No Fear — Mike Acker',
      movie: "The King's Speech (Breathing & pacing)",
    },
  },
];

export function InteractiveCoachSection() {
  const [mode, setMode] = useState<'camera' | 'vocab'>('camera');
  const [cue, setCue] = useState<'eye' | 'breathe' | 'volume'>('breathe');
  const [upgraded, setUpgraded] = useState(false);

  const cueMap = {
    eye: { label: 'Eye Contact', msg: 'Look into the camera lens', stat: '84% focus', icon: Eye, color: '#eef6f1' },
    breathe: { label: 'Pace & Breath', msg: 'Breathe · slow down slightly', stat: '142 WPM', icon: Wind, color: '#fff8db' },
    volume: { label: 'Vocal Energy', msg: 'Project a little louder', stat: '-24 dBFS', icon: Mic, color: '#deecf5' },
  };
  const activeCue = cueMap[cue];
  const CueIcon = activeCue.icon;

  return (
    <section className="py-20 px-5 md:px-8">
      <div className="max-w-[980px] mx-auto text-center">
        {/* Free-floating Sparkyyy — NO BOX enclosing him */}
        <div className="flex justify-center mb-3">
          <SparkyyyMascot size={115} mood="wave" />
        </div>

        <h2 className="font-brand text-[34px] md:text-[46px] font-bold tracking-[-0.03em] leading-[1.08] text-[#111111] mb-6">
          Meet sparkyyy, your personal coach
        </h2>

        {/* Brilliant-style Pill Radiogroup Toggle */}
        <div className="inline-flex items-center bg-[#f1f0ee] p-1.5 rounded-full border border-[#1111110d] mb-12">
          <button
            type="button"
            onClick={() => setMode('camera')}
            className={`px-7 py-2.5 rounded-full text-[14px] font-semibold transition-colors cursor-pointer ${
              mode === 'camera' ? 'bg-[#111111] text-white' : 'text-[#6f6f6f] hover:text-[#111111]'
            }`}
          >
            Live Camera
          </button>
          <button
            type="button"
            onClick={() => setMode('vocab')}
            className={`px-7 py-2.5 rounded-full text-[14px] font-semibold transition-colors cursor-pointer ${
              mode === 'vocab' ? 'bg-[#111111] text-white' : 'text-[#6f6f6f] hover:text-[#111111]'
            }`}
          >
            Vocab &amp; Prep
          </button>
        </div>

        {mode === 'camera' ? (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center text-left bg-[#faf9f6] rounded-[28px] border border-[#1111110d] p-7 md:p-10">
            <div className="md:col-span-6 space-y-4">
              <div className="text-[12px] font-semibold uppercase tracking-wider text-[#2563eb]">
                Try a live cue
              </div>
              <h3 className="text-[26px] md:text-[32px] font-medium tracking-[-0.03em] leading-[1.15]">
                Gentle nudges while you speak—never spammy.
              </h3>
              <p className="text-[15px] text-[#6f6f6f] leading-relaxed">
                Click a signal below to see how sparkyyy reacts in real time using local MediaPipe vision and Web Audio—with zero video uploaded.
              </p>
              <div className="flex flex-wrap gap-2 pt-2">
                {(Object.keys(cueMap) as Array<'eye' | 'breathe' | 'volume'>).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setCue(k)}
                    className={`px-4 py-2 rounded-full text-[13px] font-medium transition-colors cursor-pointer ${
                      cue === k
                        ? 'bg-[#111111] text-white'
                        : 'bg-white border border-[#11111114] text-[#4b5563] hover:text-[#111111]'
                    }`}
                  >
                    {cueMap[k].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="md:col-span-6">
              <div
                className="rounded-[22px] p-6 border border-[#11111110] transition-colors duration-300 shadow-[0_12px_30px_rgba(0,0,0,0.05)]"
                style={{ backgroundColor: activeCue.color }}
              >
                <div className="flex items-center justify-between text-[12px] font-semibold text-[#6f6f6f] mb-4">
                  <span className="inline-flex items-center gap-1.5">
                    <CueIcon className="w-4 h-4 text-[#111111]" /> {activeCue.label}
                  </span>
                  <span className="text-[#111111]">{activeCue.stat}</span>
                </div>
                <div className="bg-white rounded-[16px] p-5 flex items-center gap-4 border border-[#1111110a]">
                  <SparkyyyMascot size={62} animate={false} />
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#9a9a9a]">
                      sparkyyy cue
                    </div>
                    <div className="text-[17px] font-semibold text-[#111111]">
                      &ldquo;{activeCue.msg}&rdquo;
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center text-left glass-card rounded-[28px] p-7 md:p-10">
            <div className="md:col-span-6 space-y-4">
              <div className="text-[12px] font-semibold uppercase tracking-wider text-[#2563eb]">
                Interactive vocab upgrade
              </div>
              <h3 className="text-[26px] md:text-[32px] font-medium tracking-[-0.03em] leading-[1.15]">
                Turn vague filler into sharp delivery.
              </h3>
              <p className="text-[15px] text-[#6f6f6f] leading-relaxed">
                After every drill, Groq Whisper + Llama 3.3 pulls weak phrases straight from your transcript and saves sharper upgrades to your Word Bank.
              </p>
              <button
                type="button"
                onClick={() => setUpgraded(!upgraded)}
                className="btn-brilliant-primary !py-2.5 !px-5 !text-[14px]"
              >
                <Sparkles className="w-4 h-4" />
                <span>{upgraded ? 'Show original speech' : 'Upgrade this sentence'}</span>
              </button>
            </div>

            <div className="md:col-span-6">
              <div className="bg-white/90 rounded-[22px] p-6 border border-[#11111110] shadow-[0_12px_30px_rgba(0,0,0,0.05)] space-y-4">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#9a9a9a]">
                  {upgraded ? 'Upgraded · Save to Word Bank' : 'Your raw transcript'}
                </div>
                <p className="text-[17px] leading-relaxed font-medium text-[#111111]">
                  {upgraded ? (
                    <>
                      &ldquo;Our transit protocol{' '}
                      <span className="bg-[#dbeafe] text-[#1d4ed8] px-1.5 py-0.5 rounded">
                        eliminates systemic bottlenecks
                      </span>{' '}
                      across regional trade lanes.&rdquo;
                    </>
                  ) : (
                    <>
                      &ldquo;Our transit protocol,{' '}
                      <span className="underline decoration-red-500 decoration-2">um</span>,{' '}
                      <span className="bg-[#f4f4f2] px-1.5 py-0.5 rounded">
                        is really good and fixes a lot of problems
                      </span>{' '}
                      in trade.&rdquo;
                    </>
                  )}
                </p>
                <div className="pt-3 border-t border-[#1111110d] flex items-center justify-between text-[12px] text-[#6f6f6f]">
                  <span>{upgraded ? 'Fillers removed: 1 · Clarity +22%' : 'Click button on the left to test'}</span>
                  <Check className={`w-4 h-4 ${upgraded ? 'text-[#2563eb]' : 'text-[#d1d5db]'}`} />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export function TrackCurriculumExplorer() {
  const [activeId, setActiveId] = useState('mun');
  const [promptIdx, setPromptIdx] = useState(0);
  const current = TRACK_CURRICULUM.find((t) => t.id === activeId) || TRACK_CURRICULUM[0];

  const altPrompts = [
    current.prompt,
    '“What is one policy everyone agrees on in theory, yet fails in practice?”',
    '“Defend the opposite side of your own argument in 45 seconds.”',
  ];

  return (
    <section className="py-20 px-5 md:px-8 bg-[#faf9f6] border-y border-[#1111110d]">
      <div className="max-w-[1040px] mx-auto">
        <div className="text-center max-w-[660px] mx-auto mb-10">
          <h2 className="font-brand text-[32px] md:text-[44px] font-bold tracking-[-0.03em] leading-[1.1] mb-3">
            From first-year jitters to{' '}
            <span className="font-serif-italic font-normal text-[36px] md:text-[50px]">
              unprompted
            </span>{' '}
            pro
          </h2>
          <p className="text-[16px] text-[#6f6f6f]">
            Pick an arena to preview a live prompt, framework, and matched books &amp; films.
          </p>
        </div>

        {/* 5-Tab Brilliant Explorer */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-8">
          {TRACK_CURRICULUM.map((tab) => {
            const active = tab.id === activeId;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveId(tab.id);
                  setPromptIdx(0);
                }}
                className={`px-4 py-2 rounded-full text-[13px] font-semibold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#111111] text-white border-[#111111]'
                    : 'bg-white text-[#4b5563] border-[#11111114] hover:border-[#111111]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* White Interactive Preview Card */}
        <div className="bg-white rounded-[28px] border border-[#11111110] p-7 md:p-10 shadow-[0_14px_40px_rgba(0,0,0,0.05)]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Interactive Prompt Box */}
            <div className="lg:col-span-7 bg-[#faf9f6] rounded-[20px] p-6 border border-[#1111110d] space-y-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#f28c38]">
                  Unprompted topic · {current.label}
                </span>
                <button
                  type="button"
                  onClick={() => setPromptIdx((p) => (p + 1) % altPrompts.length)}
                  className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#111111] bg-white px-3 py-1.5 rounded-full border border-[#11111114] hover:bg-[#f1f0ee] cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Shuffle prompt
                </button>
              </div>

              <p className="text-[22px] md:text-[25px] font-medium tracking-[-0.025em] leading-snug text-[#111111]">
                {altPrompts[promptIdx]}
              </p>

              <div className="pt-4 border-t border-[#1111110d] flex flex-wrap items-center justify-between gap-3">
                <span className="text-[13px] font-medium text-[#6f6f6f]">
                  {current.framework}
                </span>
                <Link
                  href="/signup"
                  className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#2563eb] hover:underline"
                >
                  Practice this track <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* Right Covered Skills + Books/Movies */}
            <div className="lg:col-span-5 space-y-6">
              <div>
                <div className="text-[12px] font-semibold uppercase tracking-wider text-[#9a9a9a] mb-3">
                  Skills trained in {current.label}
                </div>
                <ul className="space-y-2.5 text-[14px] text-[#111111]">
                  {current.skills.map((s) => (
                    <li key={s} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-[#2563eb] mt-0.5 shrink-0" />
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-5 border-t border-[#1111110d] space-y-2 text-[13px]">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#9a9a9a]">
                  Recommended watch &amp; read
                </div>
                <div className="flex items-center gap-2 font-medium text-[#111111]">
                  <BookOpen className="w-4 h-4 text-[#2563eb] shrink-0" />
                  <span>{current.media.book}</span>
                </div>
                <div className="flex items-center gap-2 font-medium text-[#111111]">
                  <Film className="w-4 h-4 text-[#111111] shrink-0" />
                  <span>{current.media.movie}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
