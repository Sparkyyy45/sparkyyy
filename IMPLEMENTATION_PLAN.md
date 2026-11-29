# Implementation Plan — Unprompted Speaking & Mastery Platform

> Reference execution plan for building the **Worthfinding Speaking Mastery Platform** inside `c:\Users\suyas\Downloads\ascii`.
> **Companion Spec:** [SPEAKING_COACH_BLUEPRINT.md](./SPEAKING_COACH_BLUEPRINT.md)

---

## 1. Visual & UX Guardrails
* **Palette:** `#FFFFFF` primary canvas, `#EEF1FF` soft cobalt box fills, `#F5F5F3` off-white cards, `#0B0B0D` primary ink & `1px` borders, `#2337FF` electric cobalt accent & extruded shadows (`4px 4px 0 #2337FF`).
* **Typography:** `Fraunces` (display/scores), `Inter Tight` (UI/body), `Martian Mono` (indices, timers, telemetry).
* **Geometry:** Strictly `0px` corners, separated distinct boxes (`gap-5` / `gap-6`), crisp `lucide-react` icons, zero pill-badge clutter.
* **Motion:** `gsap` for calm, GPU-composited entrance staggers, progress bar fills, and cue transitions (`prefers-reduced-motion` safe).

---

## 2. Target Project Structure

```text
c:\Users\suyas\Downloads\ascii\
├── supabase/
│   └── schema.sql                 # profiles, sessions, vocab_bank + RLS policies
├── src/
│   ├── app/
│   │   ├── layout.tsx             # Fonts (Fraunces, Inter Tight, Martian Mono) + Nav
│   │   ├── page.tsx               # Landing Page (Pitch, 4 Pillars, Demo Preview, CTA)
│   │   ├── login/page.tsx         # Supabase Auth (Google / Email)
│   │   ├── dashboard/page.tsx     # Level Progress Bar, 6 Metrics, Next Adaptive Drill
│   │   ├── practice/page.tsx      # Live Studio (Camera + MediaPipe + Audio + Captions)
│   │   ├── report/[id]/page.tsx   # Full Post-Session Report, Rewrite, Vocab & Media
│   │   ├── vocab/page.tsx         # Personal Word Bank (saved upgrades & mastery)
│   │   ├── library/page.tsx       # Curated Books, Movies, Speeches & Articulation Drills
│   │   └── api/
│   │       ├── groq/validate/route.ts  # Pings Groq with user's key to verify validity
│   │       └── analyze/route.ts        # Stateless Whisper + Llama 3.3 pipeline
│   ├── components/
│   │   ├── Header.tsx             # Nav + Groq Key Status + Start Drill CTA
│   │   ├── GroqKeyModal.tsx       # 30s guide + key input + validation + localStorage
│   │   ├── PracticeStudio.tsx     # Main studio orchestrator (timer, cues, captions)
│   │   ├── MascotCoach.tsx        # Animated SVG+GSAP mascot (idle, cue_eye, cue_breathe, cue_volume, celebrate)
│   │   ├── CalmCueBanner.tsx      # Speech-bubble cue wrapper driven by cueEngine + MascotCoach
│   │   ├── GuidedCaptions.tsx     # PREP / STAR scaffolded strip (fades by level)
│   │   └── ScoreCard.tsx          # 6-pillar transparent metric box
│   ├── hooks/
│   │   ├── useFaceLandmarker.ts   # @mediapipe/tasks-vision (eye contact, pose, jitter)
│   │   └── useAudioAnalyzer.ts    # Web Audio AnalyserNode (dB, pauses) + MediaRecorder
│   ├── data/
│   │   ├── prompts.ts             # 60+ prompts across MUN, HR, Tech, GD, Pitch, Wildcard
│   │   └── immersion.ts           # Curated books, movies, speeches & tongue twisters
│   └── lib/
│       ├── supabase/client.ts     # Browser Supabase client
│       ├── supabase/server.ts     # SSR Supabase client
│       ├── scoring.ts             # 6-pillar weighted score & Level 1-5 progression
│       └── cueEngine.ts           # Hysteresis (2.5s) + cooldown (8s) cue state machine
└── package.json
```

---

## 3. Phased Build Checklist

### Phase 1 — Foundation, Auth & BYOK Setup
- [ ] Scaffold Next.js 15 (App Router, TypeScript, Tailwind CSS) + install `lucide-react`, `gsap`, `@mediapipe/tasks-vision`, `@supabase/supabase-js`, `@supabase/ssr`.
- [ ] Configure `Fraunces`, `Inter Tight`, `Martian Mono` and Tessel design tokens in `globals.css`.
- [ ] Write `supabase/schema.sql` (`profiles`, `sessions`, `vocab_bank` with Row-Level Security policies).
- [ ] Build `Header.tsx`, `MascotCoach.tsx` (animated SVG+GSAP companion with 5 states: `idle`, `cue_eye`, `cue_breathe`, `cue_volume`, `celebrate`), `GroqKeyModal.tsx` (mascot-guided 30s setup, stores `gsk_...` in `localStorage`, validates via `/api/groq/validate`), and `/login` (with local-demo fallback).
- [ ] Build Landing Page (`/`) clearly communicating the unprompted coaching flow, 6-metric transparency, and zero-cost BYOK model.

### Phase 2 — Live Practice Studio (`/practice`)
- [ ] Create `src/data/prompts.ts` with 60+ curated prompts across 6 tracks (`Geopolitics & MUN`, `HR & Behavioral`, `Tech Interviews`, `Group Discussion`, `Founder Pitch`, `Table Topics`) + 4 drill modes (`Guided Captions`, `Unprompted`, `Taboo Drill`, `Pause Drill`).
- [ ] Implement `useFaceLandmarker.ts` using `@mediapipe/tasks-vision` (`FaceLandmarker`):
  - Compute **Eye Contact %** (head yaw/pitch within `±15°` + iris center check).
  - Compute **Composure / Stability** (nose-tip frame-to-frame delta).
  - Cleanly handle camera permission denied / no webcam fallback.
- [ ] Implement `useAudioAnalyzer.ts` using `AudioContext` + `AnalyserNode` + `MediaRecorder`:
  - Compute rolling RMS dB volume (`< -42 dBFS` = too quiet) and silence gaps (`> 3.5s`).
  - Record clean audio (`audio/webm` / `audio/mp4`) for Groq Whisper.
- [ ] Implement `cueEngine.ts` + `CalmCueBanner.tsx` + `MascotCoach.tsx`:
  - Max 1 cue visible at a time, `2.5s` trigger threshold, `8s` cooldown.
  - Mascot animates in sync with the cue (slow 4s breathing pulse for `"Breathe · slow down"`, eye glance for `"Look into the camera"`, wave ripple for `"Speak up"`).
- [ ] Implement `GuidedCaptions.tsx`:
  - Shows `PREP` (`Point → Reason → Example → Point`) or `STAR` milestones timed to session progress; automatically fades/hides at Level 3+.

### Phase 3 — Zero-Cost Groq Pipeline (`/api/analyze`) & Report (`/report/[id]`)
- [ ] Build stateless `/api/analyze/route.ts`:
  - Reads user's Groq key from `x-groq-key` request header (never logged or persisted).
  - Calls Groq `whisper-large-v3-turbo` (`response_format=verbose_json`) → extracts transcript, word/segment timestamps, pause durations, filler word counts, actual WPM, and low-confidence (`avg_logprob`) words for pronunciation review.
  - Calls Groq `llama-3.3-70b-versatile` (JSON mode) → returns `structure_score`, `clarity_score`, `filler_highlights`, `confident_rewrite_60s`, `vocab_upgrades` (3–5 weak → strong pairs), `pronunciation_notes`, `next_adaptive_drill`, and matched `media_recommendation`.
- [ ] Compute overall score (`0–100`) and updated Level (`1–5`) via `src/lib/scoring.ts`.
- [ ] Persist session to Supabase `sessions` (or `localStorage` fallback in demo mode) and render `/report/[id]`.

### Phase 4 — Mastery Dashboard, Word Bank & Immersion Library
- [ ] Build `/dashboard`:
  - **Confidence Progress Bar** (`Level 1 → Level 5`) with `MascotCoach` celebrating streaks/milestones, 6 transparent metric cards with session-over-session deltas, **Today's Next Adaptive Drill** CTA, and recent session list.
- [ ] Build `/vocab`:
  - Personal Word Bank storing saved weak→strong phrase upgrades with `Mastered` toggles; surfaces 1 saved phrase as a bonus challenge in `/practice`.
- [ ] Build `/library`:
  - Curated Books, Movies, Speeches to shadow, and Consonant/Articulation warmups (`src/data/immersion.ts`) filterable by track and weakest pillar.

---

## 4. Verification Checklist (Before Launch)
- [ ] `npm run build` passes with zero TypeScript/ESLint errors.
- [ ] Test `/practice` with real webcam + mic (verify MediaPipe landmarks, calm cue cooldowns, and `MediaRecorder` blob output).
- [ ] Test `/api/analyze` end-to-end with a real free Groq API key (`gsk_...`).
- [ ] Verify responsive layout at `1440×900` (desktop) and `390×844` (mobile) with zero console errors.
- [ ] Deploy to Vercel Hobby + connect Supabase project env vars (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`).
