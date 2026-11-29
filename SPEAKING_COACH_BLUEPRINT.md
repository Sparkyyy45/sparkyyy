# Unprompted Speaking & Public Speaking Mastery Platform — Complete Blueprint

> **Purpose:** A complete, zero-infrastructure-cost (BYOK Groq + Supabase Free Tier) platform that trains students, MUN delegates, interview candidates, and founders to speak confidently on the spot—combining real-time camera/voice coaching, guided-to-unprompted drills, full performance transparency, vocabulary upgrades, pronunciation checks, and curated books/movies/speeches.

---

## 1. Raw Founder Prompts (Verbatim)

1. **Core Product Vision:**
   > "how about a platform where i teach students to speak like unprompted? like they get a topic and they gotta speak okay? and we analyse everything like when they are speaking they see screen with their camera and we give lil cues like look in camera , breathe speak up, dont get too overexcited n all krke and ag=fter they finish we give em a full report assesment, like content, face confidence full report okay? and we structure acc to them then like we take them to most confident version unprompted of themselves personalised"

2. **Backend, Face Analysis & Reference Request:**
   > "the main thing here is full backend and architecture thing no? like how'd we analyse and yk face analyse too take some refrence from [ShettyGagan/Pitchperfect](https://github.com/ShettyGagan/PitchPerfect) too please"

3. **System Design Verification:**
   > "okay so system design i ek image bna taaki usko verfiy kr saku m tere liye"

4. **Zero-Cost BYOK (Groq), Auth, Captions & Personalization Loop:**
   > "no like system wala bhi cuz we need a proper a user practices we gotta store it to yk make him better and all that personalisation process bru and making perfect progress bar and everything just for him, maybe givin him captions sometimes to practice n all ye sab he opens our platform logn in and then all that i gotta plan perfectly and since i cant spend any money, i'd ask each user to create their own api key at groq and use that so we gotta make it fit perfectly too that user enters their key n works out perfectly and in login they get practice and all that wtv"

5. **Beyond Practice — Full Mastery, Tracks, Vocab, Pronunciation & Media:**
   > "only practice? or others too like we wanna take him to best level okay? so that's why and we'd give random topics to him , acc to his choice like yk geopolitical for mun people maybe, hr interview for plaement people, tech interview, behavorial , gd like that n yk tell me only practice would suffice?, i want like him to have full transparency, like his performance, maybe vocab improve krva skte uski yk? suggestig books to read, movies to watch, pronunciation, a lot bruuuu....i want them to become best public speaker toh uske hisaab se , my ideas plus research public speaking forums n everything n add them tooo"

---

## 2. System Design Architecture (4-Stage BYOK + Zero-Lag Model)

*Note: `ShettyGagan/PitchPerfect` is not publicly accessible, so the architecture below uses the proven production pattern for low-latency AI speaking coaches: **real-time vision/audio in-browser (0ms lag, \$0 server cost)** + **post-session Groq BYOK analysis** + **Supabase Auth & Postgres**.*

### Stage 1: Auth, BYOK Setup & Personal Dashboard
* **Supabase Auth (Free Tier):** Google / Email login.
* **BYOK Key Vault:** User creates their own free **Groq API key** (`gsk_...`) via a 30-second guided modal, validates it with a test ping, and stores it locally (`localStorage` / user-scoped). **Platform AI cost = ₹0.**
* **Onboarding Track Selection:** User picks primary arena(s):
  * `Geopolitics & MUN`
  * `HR & Behavioral`
  * `Tech & System Interviews`
  * `Group Discussions (GD)`
  * `Founder & Product Pitch`
  * `Impromptu / Table Topics`
* **Personal Dashboard:** Displays **Confidence Progress Bar (Level 1 → Level 5)**, 6 transparent pillar scores, session history, saved Vocabulary Word Bank, and **Today's Next Adaptive Drill**.

### Stage 2: Practice Studio (100% In-Browser, 0ms Lag)
1. **Prompt & Scaffolded Captions Engine:**
   * Generates random unprompted topics tailored to the user's selected track + difficulty.
   * **Guided Captions Mode (Beginners):** Displays live structure cues on screen (e.g., `[0:00 Hook / Stance]`, `[0:15 Reason]`, `[0:30 Example]`, `[0:50 Clean Close]`) or `PREP` / `STAR` prompts. As the user's progress bar climbs, captions automatically fade into **pure Unprompted Mode**.
2. **Webcam → MediaPipe Face Landmarker (`@mediapipe/tasks-vision`):**
   * Runs locally at 15–30fps (478 3D face landmarks + 52 blendshapes + head pose matrix).
   * **Eye Contact %:** Head yaw/pitch (`> ±15°`) + iris gaze drift.
   * **Composure / Over-Excitement:** Nose-tip movement velocity + brow/blink tension blendshapes.
3. **Microphone → Web Audio API (`AnalyserNode`) + Live Speech:**
   * **Volume (RMS dB):** Detects speaking too quietly (`< -42 dBFS`) or long dead-air silences (`> 3.5s`).
   * **Pace (WPM):** Rolling 10-second words-per-minute window (`> 165 WPM` triggers slow-down cue).
4. **Calm Cue Overlay (Delivered by the App Mascot):**
   * Instead of cold system alerts, a **geometric cobalt mascot companion** (inspired by Duolingo's Duo, styled in the `#2337FF` / `#0B0B0D` isometric block aesthetic) delivers **max 1 subtle cue at a time** (with `2.5s` trigger threshold and `8s` cooldown):
     * `"Look into the camera"` (mascot eyes glance toward lens)
     * `"Speak up slightly"` (subtle sound-wave pulse)
     * `"Breathe · slow your pace"` (mascot animates a slow 4s breathing expand/contract for the speaker to mirror)
     * `"Steady your posture"`
   * **Full-App Mascot Integration:** The same mascot guides **BYOK Groq Key onboarding**, celebrates **Level-Up & Progress Bar milestones** on `/dashboard`, and summarizes **Report takeaways & Vocab challenges** on `/report/[id]`.

### Stage 3: Zero-Cost AI Pipeline (User's Groq Key)
When the user clicks **Finish**, the app sends `{ audioBlob, telemetrySummary, track, prompt, userGroqKey }`:
1. **Groq Whisper (`whisper-large-v3-turbo`):**
   * Produces full transcript with word-level timestamps, pause durations, filler word counts (`um`, `uh`, `like`, `basically`, `actually`), and word-level confidence/clarity flags (for pronunciation review).
2. **Groq Llama 3.3 70B (`llama-3.3-70b-versatile`, structured JSON output):**
   * **Structure Score (0–100):** Evaluates Hook → Point → Example → Close (or `STAR` for HR).
   * **Clarity & Relevance:** Did they answer the prompt directly without rambling?
   * **Vocabulary Upgrades:** Extracts 3–5 weak/vague phrases from their transcript and suggests sharper alternatives (saveable to their Word Bank).
   * **Confident Rewrite:** Rewrites *their own* idea into a crisp 60-second delivery.
   * **Personalized Next Drill & Media Recommendation:** Picks the next exercise + book/movie/speech based on their weakest metric.

### Stage 4: Progress, Transparency & Adaptation Loop (Supabase Postgres)
* Saves every session's 6 sub-scores, transcript, and vocab upgrades to Postgres.
* Recalculates the user's **Confidence Progress Bar** and unlocks harder drills (reducing caption scaffolding over time).

---

## 3. Beyond Practice: The 4-Pillar Mastery Curriculum

Grounded in **Toastmasters Table Topics**, **r/PublicSpeaking**, and **speech coaching curricula**:

### Pillar A: Impromptu Frameworks (Mental Tracks)
* **PREP:** Point → Reason → Example → Point (best for GD, MUN, opinions).
* **STAR:** Situation → Task → Action → Result (best for HR & Behavioral).
* **Past–Present–Future:** Great for trend/industry/tech questions.
* **Rule of Three:** Structuring any answer into 3 crisp pillars.
* **The Bridge Technique:** Buying 2–3 seconds calmly or pivoting gracefully on curveball questions.

### Pillar B: Targeted Micro-Drills
1. **The Taboo Drill:** Speak for 60s on a topic while banning filler words (`um`, `uh`, `like`) and weak adjectives (`very`, `good`, `bad`, `really`).
2. **The Strategic Pause / Hard-Stop Drill:** Forces 2-second deliberate silences between points instead of panicking into fillers.
3. **The 1-Minute Random Word Drill:** Toastmasters-style lateral thinking from a single random word.
4. **Pronunciation & Articulation Lab:** Consonant-clarity tongue twisters + Whisper low-confidence word flags (showing which words came out mumbled/slurred).

### Pillar C: Vocabulary & Phrasing Upgrade
* Pulls weak phrases directly from the user's own transcript (*"I think it's really good..."* → *"It solves a critical bottleneck..."*).
* **Personal Word Bank:** Users save upgraded words/phrases and get challenged to naturally use 1 saved phrase in their next session.

### Pillar D: Curated Immersion (Books, Movies & Speeches Matched to Weakness)
* **Pacing, Breathing & Anxiety:**
  * *Movie:* *The King's Speech* (diaphragmatic breathing & cadence)
  * *Drill:* 3-second pause before answering
* **Persuasion, MUN & Geopolitics:**
  * *Book:* *Prisoners of Geography* (Tim Marshall) · *Made to Stick* (Chip & Dan Heath)
  * *Movie:* *12 Angry Men* (structured persuasion under pushback)
  * *Shadowing:* Oxford Union / UN Security Council 2-minute rebuttals
* **Storytelling & Behavioral Interviews:**
  * *Book:* *Storyworthy* (Matthew Dicks)
  * *Framework:* 5-second scene-setting + concrete stakes

---

## 4. Full Transparency Metrics & Progress Bar

Every session is scored transparently across **6 Pillars (0–100 each)**:

| Pillar | Source | Target Benchmark |
| :--- | :--- | :--- |
| **1. Eye Contact** | MediaPipe Face Landmarker | `≥ 75%` lens focus |
| **2. Pace (WPM)** | Audio duration + Whisper words | `125–155 WPM` |
| **3. Vocal Energy** | Web Audio RMS dB variance | Steady projection, no trailing off |
| **4. Filler Control** | Whisper transcript regex + pauses | `< 2` fillers per minute |
| **5. Structure & Content** | Groq Llama 3.3 rubric | Clear Hook → Point → Example → Close |
| **6. Articulation** | Whisper word-level clarity | Crisp endings, minimal slurring |

**Level Progression:**
* **Level 1 — Hesitant Speaker** (`0–39`): Guided Captions ON, 45s prompts.
* **Level 2 — Structured Speaker** (`40–59`): Partial Captions (`Hook` + `Close` only), 60s prompts.
* **Level 3 — Composed Speaker** (`60–74`): Unprompted Mode, Taboo word constraints.
* **Level 4 — Persuasive Speaker** (`75–89`): Curveball follow-up questions + 90s drills.
* **Level 5 — Unprompted Pro** (`90–100`): Zero scaffolding, high-pressure MUN/GD/Pitch simulations.

---

## 5. Finalized Tech Stack (Best + 100% Free to Run)

| Layer | Choice | Cost | Why This Wins |
| :--- | :--- | :--- | :--- |
| **App & API** | **Next.js 15 (App Router, TS)** | **₹0** | Unified React UI (live webcam/audio studio) + API routes + SSR auth. |
| **Styling & Motion** | **Tailwind CSS + Lucide + GSAP** | **₹0** | Clean white/`#EEF1FF`/`#2337FF` Tessel UI, crisp SVG icons, 60fps transitions. |
| **Hosting** | **Vercel Hobby** | **₹0** | Zero-config Next.js deploys, 100GB bandwidth/mo, serverless routes included. |
| **Auth & Database** | **Supabase (Auth + Postgres)** | **₹0** | 50k MAU + 500MB DB free, Google/Email login, Row-Level Security (RLS). |
| **Real-Time Vision** | **`@mediapipe/tasks-vision`** | **₹0** | Runs 100% in-browser (WebGL/WASM): 478 face landmarks, eye gaze, head pose. |
| **Real-Time Audio** | **Web Audio `AnalyserNode` + `MediaRecorder`** | **₹0** | Cross-browser dB volume & pause detection (no Safari/Firefox Web Speech failures). |
| **Post-Session AI (BYOK)** | **User's Free Groq Key** | **₹0** | `whisper-large-v3-turbo` (timestamps + `avg_logprob` clarity) + `llama-3.3-70b-versatile` (JSON grading, vocab, rewrite). |

### Core Postgres Tables (Supabase)
* `profiles`: `id (uuid)`, `email`, `selected_tracks (text[])`, `current_level (int)`, `overall_score (int)`, `created_at`
* `sessions`: `id (uuid)`, `user_id`, `track`, `prompt`, `mode (guided|unprompted|taboo)`, `duration_sec`, `eye_contact_pct`, `wpm`, `filler_count`, `volume_score`, `structure_score`, `articulation_score`, `overall_score`, `transcript`, `ai_feedback (jsonb)`, `created_at`
* `vocab_bank`: `id (uuid)`, `user_id`, `weak_phrase`, `upgraded_phrase`, `context_note`, `mastered (bool)`, `created_at`
