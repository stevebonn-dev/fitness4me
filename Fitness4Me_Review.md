# Fitness4Me – Code Review & Improvement Report (v2)

**Updated:** 3 Dec 2026, after the follow-up work on storage, offline install, the Health tab, rest sounds and body goals.
**Scope:** the original `index.html` (single-file web app, 1,531 lines) and everything changed since.
**Deliverable:** the folder `Documents\Fitness4Me\` – `index.html`, `sw.js`, `manifest.webmanifest`, `icons\`, `SETUP_GUIDE.md` – ready to upload to GitHub Pages. Data from every earlier version is moved over automatically on first start.

---

## 0. What changed since the first review

| Area | First review | Now |
|---|---|---|
| Storage | localStorage, ≈5 MB in total | **IndexedDB** (usually hundreds of MB or more); existing data moved automatically |
| Offline / install | Recommended as a next step | **Done:** service worker, manifest, icons, "new version – Reload" notice |
| Daily Apple Health data | Shortcut opening a link | Shortcut copies the data → **📋 Paste from Shortcut** (works with the Home Screen app) |
| HRV history | Only via the full `export.xml` | Also the **F4M Health History** Shortcut (last 90 days) |
| Body data | – | **Weight, body fat, lean mass, fat mass** with trends and an editable log |
| Goals | – | **Weight, body fat and lean-mass goals** with progress, pace and forecast |
| End of rest | Three beeps | **9 sounds** + silent, volume, countdown pips, screen flash, keep screen on |
| Import | One file at a time | **Many files at once**, Shortcut text files, up to 150 MB per file (`export.xml` any size) |
| Start-up error in the preview | – | Found and fixed (see bug 21) |
| Machines | Plates and kg could not be compared | **kg per plate per machine** (⚙️): kg shown next to plates, plate + kg sessions combined in charts, kg history converted into plate targets |
| Muscles | Only for the readiness score, from library text | **13 muscle groups** detected from library + exercise names (EN/DE), user override per exercise; **recovery tiles** and an **8-week hard-sets heat map** on Home; readiness uses the same groups |
| Apple Health export | Read on the main thread | **Background reading on up to 4 cores**, faster attribute parsing, live found-so-far counts, *Continue in background*, cancel |
| Time under tension | – | **Set timer with Mentzer tempo coach** (4-2-4 default, own tempo per exercise), TUT saved per set, TUT target in the progression rules |
| Backups | Manual export only | **Backup reminder** on Home (default monthly, only when there is new data); on iPhone **Back up now** opens the Share sheet → Save to Files / iCloud Drive |

---

## 1. Executive summary

The original app had a good core (Heavy Duty one-set-to-failure logging, last-workout recall, GymBook import, a recovery advisor), but several bugs silently corrupted or misread data:

1. **Imported weights became nonsense plate counts** (80 kg → "25 plates"), and later plate changes were hidden behind a stale kg value.
2. **The Apple Health JSON import could not read real Health Auto Export files**, and summed every night in a file plus "In Bed" time as sleep.
3. **The recovery advisor used fixed HRV thresholds** (40/60 ms), ignored how old the data was, and said "Fully Recovered" with no data.
4. **An active workout was lost on reload**, "Log Set" didn't log anything, and the rest timer wasn't visible during the workout.
5. **The CSV import depended on fixed column positions**, and unreadable dates were imported as *today*.

All of these are fixed. Since the first review the app has also become an **installable offline app** with storage for years of data, a **Health tab** for HRV, sleep, resting heart rate, weight and body fat, **body goals with forecasts**, a choice of **end-of-rest sounds**, and **multi-file imports**.

---

## 2. Bugs found (and fixed)

### 2a. Found in the first review

| # | Severity | Bug | Effect | Fix |
|---|---|---|---|---|
| 1 | 🔴 High | `plates: Math.max(1, Math.min(25, Math.round(weight)))` on GymBook import | 62.5 kg → 25 "plates"; routine templates inherit it | Kg and plates stored separately; per-exercise load unit. Migration repairs old data |
| 2 | 🔴 High | Changing plates in a workout doesn't update the copied `weightKg`; History shows `weightKg` first | History/analytics show the template weight, not what you lifted | One load value per set; migration detects which value was real |
| 3 | 🔴 High | Health JSON parser expects `heartRateVariabilitySDNN` / `sleepAnalysis` at top level | Real Health Auto Export files (`data.metrics[]`) are never recognised | New parser for HAE `data.metrics` + `data.workouts`, legacy shapes, Apple `export.xml` |
| 4 | 🔴 High | Sleep = sum of all `InBed` + `Asleep` records | Double counting; multi-day files give e.g. "143 h" | Per-night union of asleep stages only (In Bed / Awake excluded) |
| 5 | 🔴 High | `parseGymBookDateTime` falls back to `Date.now()` | Historic rows with unreadable dates are logged as *today* | Unreadable dates are reported and left out |
| 6 | 🟠 Med | `updateRecoveryAdvisor()` overwrites `#last-trained`; `updateLastTrained()` then reads `null` | TypeError once health data exists | Readiness card rebuilt |
| 7 | 🟠 Med | `currentWorkout` in memory only | Reload / app switch / iOS memory eviction loses the session | Active workout saved after every change and restored on start |
| 8 | 🟠 Med | `logSet()` only starts the timer; all template sets saved on Finish | Sets you didn't do are saved as done | Sets are ticked ✓; Finish asks whether to save only ticked sets |
| 9 | 🟠 Med | No HTML escaping of names/notes | Quotes break selects; imported text can inject HTML/JS | All user/imported text escaped; IDs sanitised |
| 10 | 🟠 Med | No error handling on load/save; full storage ignored | Corrupt storage stops the app; data silently lost | Guarded load/save with a visible warning |
| 11 | 🟠 Med | Backup import replaces whole arrays, no versioning | Restoring an old backup wipes newer history | Schema version + migration; **Merge** (de-duplicated) or **Replace** |
| 12 | 🟡 Low | CSV merge doesn't de-duplicate | Re-importing doubles history | Workout fingerprint → duplicates skipped |
| 13 | 🟡 Low | `setInterval` countdown + blocking `alert()` | Drifts/freezes in the background; alert blocks the UI | Timer based on an end time; sound, screen flash, message (see section 8) |
| 14 | 🟡 Low | Rest timer only on the Home tab | Invisible while you train | Floating timer bar with −15 / +15 / stop on every tab |
| 15 | 🟡 Low | Font size set on `body`, layout uses `rem` | Headings/inputs don't scale | Applied to the root element |
| 16 | 🟡 Low | Profiles only stored a name; data shared | Feature didn't work | Real per-profile storage, switch and delete |
| 17 | 🟡 Low | Analytics matched names case-sensitively, assumed sorted history | "Pec deck" ≠ "Pec Deck"; wrong "recent" sessions | Canonical name index, sorted by date |
| 18 | 🟡 Low | `parseInt(hours) \|\| 12` turns 00:xx into 12:xx | Wrong times | Proper time parser (24 h + AM/PM) |
| 19 | 🟡 Low | Wrong nav tab highlighted from "No Active Workout" | Confusing | Navigation by `data-section` |
| 20 | 🟡 Low | App Store link ID `id1115567461` | The listing I found uses `id1115567069` – please check | Link replaced with in-app instructions |

### 2b. Found during the follow-up work

| # | Severity | Bug | Effect | Fix |
|---|---|---|---|---|
| 21 | 🔴 High | The script contained the literal text `<!DOCTYPE HealthData` and `<?xml` (used to recognise an Apple Health export) | The Quick preview reported a runtime error on every load; a diagnostic build pointed to exactly that line. Other hosts that embed HTML may react the same way | Those strings are now built while the app runs. Start-up is also hardened: each step runs on its own, problems appear in an in-app diagnostics box instead of stopping the app. No error has been reported since |
| 22 | 🟠 Med | Sleep segments were dated by the day they end | A segment ending at 23:50 counted for the previous day, splitting one night across two days | A night belongs to the day of (segment end + 6 h) – everything ending before 18:00 counts for that day |
| 23 | 🟠 Med | "Next suggested training day" parsed its own date string wrongly | Showed "Thursday, 1 Jan" | Fixed |
| 24 | 🟡 Low | Undo snapshot stored a full second copy in localStorage | Halved the usable 5 MB; could fail with a large history | Snapshot stored in IndexedDB |
| 25 | 🟡 Low | Sleep given in seconds (`27000`) or as `7 Std., 25 Min.` not recognised | Values ignored | Both formats read |
| 26 | 🟡 Low | Adding "pec deck" to a routine that already has "Pec Deck" | Duplicate exercise | Matched to the existing name and blocked with a message |
| 27 | 🟡 Low | Pasted health text was passed through a URL change that can be blocked | Paste failed in some browsers | Parsed directly |

---

## 3. UI / UX improvements

**Navigation:** five tabs – 🏠 Home · 💪 Workout · ❤️ Health · 📊 History · ⚙️ Settings.

**Workout**
- **⚙️ per exercise:** kg per plate and own tempo; kg shown under each set ("≈ 42.5 kg").
- **▶ Start set:** set timer with tempo coach (Up / Hold / Down, beeps), **■ Stop** saves the TUT, ticks the set and starts the rest timer; **⏱ TUT** under each set to type it.
- **Set rows for phones:** − / + steppers instead of three long drop-downs per set, a tap-to-cycle set type (FAIL / WARM / TGT / DROP) and a ✓ button.
- **Pre-filled from your last session.** A **🎯 target box** shows today's goal ("8 plates × 6+ – you hit 10 reps, increase the load") with one-tap **Apply**.
- **Cardio exercises** (minutes / km).
- **Resume banner** for unfinished workouts, **Discard workout**, live "x / y sets done".
- **🔔 button** next to the workout name to mute or unmute the rest sound.

**Home**
- **💾 Time for a backup** banner when a backup is due (Back up now / Later = 3 days).
- **Readiness ring** (0–100) with status, Heavy Duty advice, next suggested day and the reasons.
- **Health today:** latest HRV, sleep, resting HR, weight and body fat as chips, plus goal progress ("🎯 Weight 46 % · 3.2 kg to go"); **📋 Paste from Shortcut**.

**Health tab (new)**
- **Paste / import** buttons and short instructions for every Apple Health route.
- **Manual entry** for date, weight, body fat, HRV, resting HR, sleep and a 1–5 "how do you feel". Commas and "180 lb" are accepted; empty fields keep existing values.
- **🎯 Body goals** (section 4.6).
- **📈 Trends** for HRV, weight, body fat, lean mass, fat mass, sleep or resting HR over 30 days / 90 days / 12 months / all: daily dots, 7-day average, your normal HRV range, sleep target or goal as a dashed line, plus tiles for latest value, 7-day average, change vs. 30 days ago, range and weekly trend.
- **🗒️ Log** of all days with ✏️ edit and 🗑 delete.

**Settings**
- **📲 Install & Offline:** shows whether the app is installed and works offline; install button where the browser offers one.
- **🔔 Rest Timer & Sound:** default rest, sound, volume, countdown pips, keep screen on, ▶︎ Play sound.
- **Storage info:** IndexedDB / localStorage / not available, MB used of available.
- **Backup reminder:** Off / Weekly / Every 2 weeks / Monthly, with the date of the last backup.
- **Diagnostics box** that appears only if something goes wrong.

**General:** toasts instead of `alert()`, modals close with ✕ / tapping outside / Esc, bottom-sheet modals on mobile, iPhone safe-area padding, semantic buttons, `aria` labels, reduced-motion support, a "new version – Reload" banner after an update.

---

## 4. Algorithms

### 4.1 Recovery / readiness
HRV differs a lot between people, so the score compares you with **your own baseline**:

| Component | Method | Weight |
|---|---|---|
| HRV | ln(HRV), 3-day mean vs. 60-day baseline → z-score. z ≥ 0 = 100; each −0.5 SD ≈ −20 points. Needs 7 days; until then generic ranges at half weight | 40 % |
| Sleep | Last night vs. target (default 7.5 h), −25 points per missing hour, −10 if 3-night sleep debt > 3 h | 30 % |
| Resting HR | Δ vs. 30-day average: ≤ +2 bpm ok, +3–5 / +6–8 / > 8 bpm penalised | 15 % |
| Feel (1–5) | Subjective readiness | 15 % |
| **Training (Mentzer)** | Days since the **same muscles** were trained vs. minimum rest (default 4 days); capped at "caution" before the minimum. Strength drop on ≥ 50 % of the routine's exercises → "add 1–2 rest days" | 40 % of total (physiology 60 %) |

Stale data (older than yesterday) is ignored, no data means "not enough data", and unusually high HRV (z > 2) is flagged. Weight and body fat are **not** part of the readiness score.

### 4.2 Progression (double progression for one set to failure)
Top working set, rep range default 6–10: reps ≥ max → **increase load** (+1 plate, or +2.5 kg / +5 kg above 100 kg); in range → same load, **≥ 1 more rep**; below min → same load; twice in a row → −10 % and rebuild.

### 4.3 Strength analytics
Estimated 1RM (Epley, capped at 15 reps) per session → trend %, best value, **PR** markers, volume, trend line, and top-set TUT when logged. With a machine's **kg per plate** set, plate sessions are converted (kg = extra kg + plates × kg per plate) and shown together with kg sessions; without it, the minority unit is hidden and the app offers to set it.

### 4.3b Time under tension (new)
- **Tempo** = seconds up / hold / down (default Mentzer 4-2-4 = 10 s per rep; a 4th "pause" phase is accepted, e.g. 3-1-3-0). Own tempo per exercise.
- **TUT target** = rep range × seconds per rep (6–10 × 10 s = 60–100 s).
- **Set timer:** shows time, estimated rep and current phase with countdown; beeps at each phase change (optionally a tick every second). Timing is based on timestamps, so it stays exact even if the screen redraws. Sets shorter than 3 s aren't saved; a forgotten timer stops after 15 min.
- **Progression (extends 4.2):** top of the TUT target → **add load** even if the reps are below the top of the range; reps below the minimum but TUT within the target → treated as in range (beat it by a rep or a few seconds). Without logged TUT the rules are unchanged.
- **Conversions:** last session in kg, today in plates (or the other way round) → the target is converted with the machine's plate weight, e.g. "Last time 42.5 kg ≈ 8 plates".

### 4.3c Muscle groups & weekly volume (new)
- **13 groups:** chest, back, shoulders, traps, biceps, triceps, forearms, abs, lower back, quads, hamstrings, glutes / hips, calves.
- **Detection order:** your choice (⚙️) → exercise library muscles (primary/secondary text, EN/DE aliases, e.g. *Pectorals*, *Brust*, *Latissimus*) → exercise name rules (≈ 25 patterns, most specific first, e.g. *leg curl* before *curl*, *upright row* before *row*; 66 of 66 test names correct) → library body region → "no muscles known" list.
- **Hard set** = a non-warm-up set with reps, time or load. Primary muscle = 1 set, secondary = ½ set; summed per Monday-based week for the last 8 weeks, plus a 4-week average.
- **Recovery status** = days since the muscle was last trained as primary vs. minimum rest: < ½ → recovering, < 1 → almost, ≤ 14 days → ready, > 14 → overdue. The readiness score (4.1) now compares routines by these groups instead of raw library text.

### 4.4 Sleep per night
Asleep stages (Core, Deep, REM, Asleep) are merged into one time span per night, so overlapping iPhone and Watch records aren't counted twice; In Bed and Awake are ignored. The night is dated by the morning it ends (bug 22). The Shortcut, Health Auto Export and `export.xml` all go through the same logic.

### 4.5 Body composition
- **Weight** 25–350 kg (lb converted), **body fat** 2–70 % (Apple's `0.162` becomes 16.2 %). Several readings on one day are averaged.
- **Lean mass = weight × (1 − body fat %)**, **fat mass = weight × body fat %** – only for days with both values.
- **Weekly trend** = least-squares slope over the last 4 weeks; needs at least 4 entries spread over ≥ 10 days.

### 4.6 Body goals (new)
Goals for **weight, body fat and lean mass**, each with an optional target date.

- **Current value = 7-day average**, so daily water swings don't count. **Start** = your 7-day average on the day the goal was set; editing the target keeps it, unless the goal changes direction or you tick "Restart progress".
- **Progress** = distance covered from start to target (0–100 %); "reached" within 0.1 of the target, celebrated once.
- **Pace** = 4-week trend (above); it is ignored if the last entry is more than 14 days old.
- **Forecast** = remaining amount ÷ pace; more than 3 years is shown as "more than 3 years".
- **Needed pace** = remaining amount ÷ weeks until the target date.

| Status | When |
|---|---|
| 🎉 Reached | Within 0.1 of the target |
| ✅ On track | Forecast is on or before the target date |
| 📈 On pace | No target date, moving the right way |
| ⚠️ Behind | Forecast is after the target date – shows the weekly pace needed |
| ➖ No clear change | Less than 0.05 kg/week (0.03 for body fat and lean mass) |
| ↩︎ Moving away | Trend goes the other way |
| ⌛ Overdue | Target date has passed |
| ⏳ Not enough data | Fewer than 4 entries over ~2 weeks, or last entry > 14 days old |

**Rule-of-thumb hints** appear when the needed or current pace is aggressive: weight loss above ~1 % of body weight per week, weight gain above ~0.5 kg/week, lean-mass gain above ~1 kg/month, body-fat loss above ~1.5 %-points/month. A body-fat goal also shows the body weight it implies at your current lean mass. These are general guidelines, not medical advice.

---

## 5. Performance, storage & offline

| Issue (original) | Impact | Now |
|---|---|---|
| Each exercise card re-sorted the whole history | Slow with years of data | One exercise index, rebuilt only when history changes |
| Whole workout re-rendered (≈ 5,000 `<option>` nodes) on every change | Lag on phones | Number inputs; only the changed card is redrawn |
| `innerHTML +=` in loops | Quadratic re-parsing | Built once, set once |
| History / library rendered everything | Slow long lists | History in pages of 25; library search shows up to 200 |
| Every keystroke wrote all data to localStorage | Slow, ≈5 MB limit | **IndexedDB**, saves batched (300 ms); **during a workout only the active session is written** |
| `export.xml` (often hundreds of MB) | Would crash if read at once; later read on the main thread | Read in 4 MB slices **in background Web Workers – up to 4 in parallel** for files > 48 MB (split at tag boundaries, results merged); faster attribute and date parsing; main-thread fallback |

### Storage
- **IndexedDB**, built into every browser – GitHub Pages needs no server or setup. Each profile's data is split into parts (settings & routines, history, health, active workout, undo) so a workout only rewrites the small part that changed.
- **Fallbacks:** localStorage if IndexedDB is missing, memory-only in previews or private mode (with a warning).
- **Moving old data:** on first start the old localStorage data is copied over; the old copy is deleted only after the new one reads back correctly.
- The app asks the browser to protect its storage from automatic clean-up and reconnects once if Safari drops the database connection in the background.
- **Data size:** a day of health values ≈ 100 bytes (10 years ≈ 0.4 MB); a workout ≈ 1–2 KB.

### Offline & install
- **Service worker** caches the app on first visit; after that it opens instantly without internet and refreshes the cache in the background. When a new `index.html` has been uploaded, the app shows "A new version was downloaded – Reload".
- **Manifest + icons** for "Add to Home Screen" on iPhone and "Install app" in Chrome/Edge.
- The service worker only starts from an `https` address and not inside embedded previews.

### Apple Health import speed (measured on a server CPU, not an iPhone)
| Synthetic 60 MB export | Old reader | New, 1 thread | New, 4 threads |
|---|---|---|---|
| Typical (≈ 6 % useful records) | 332 ms | 291 ms (1.1×) | ≈ 3–4× (estimated) |
| Worst case (≈ 40 % useful records) | 1,449 ms | 795 ms (1.8×) | ≈ 6× (estimated) |

- Results were identical to the old reader in every test, also with 20-way splits and odd chunk sizes.
- On one thread most of the time goes into turning bytes into text, which can't be avoided; the big gain comes from using several cores. The 4-thread figure is estimated from the slowest of 4 parts run one after another (2.2× / 3.4× / 4.3× for 2 / 3 / 4 parts); a real iPhone will be slower overall and its efficiency cores add less.
- The screen stays responsive throughout, and the import can continue in the background while you use the app.

---

## 6. Apple Health integration – current setup

A web app **cannot read HealthKit directly**; only native iOS apps can. These routes are built in:

| Route | Data | Best for |
|---|---|---|
| **A. F4M Morning Health** Shortcut → copy → 📋 Paste from Shortcut | HRV, resting HR, last night's sleep (optionally weight/body fat) | **Daily**, two taps |
| **B. F4M Health History** Shortcut → copy → paste | Last 90 days of HRV (optionally resting HR, weight, body fat) | Your HRV baseline right away |
| **C. Apple Health `export.xml`** | HRV, sleep, resting HR, weight, body fat, cardio workouts – any size | **Everything since you got the Watch**, once |
| **D. Health Auto Export JSON** | Same metrics; many files at once | If you already use that app |
| **E. Manual entry** (Health tab) | All values incl. weight and body fat | Scales without Apple Health, quick fixes |
| **F. Native wrapper** (future) | Live background sync | Only if the app becomes a product |

**Writing back:** the optional **Log Strength Workout** Shortcut saves finished workouts in Apple Health. Strength workouts coming back from Apple Health are skipped on import to avoid duplicates; cardio workouts are imported.

**Text format the Shortcuts produce** (also accepted from `.txt` files and links):
```
F4M health
hrv: 54.2
rhr: 52
sleep segments:
2026-12-02T23:10:00+01:00|2026-12-03T06:40:00+01:00|Core
hrv|2026-11-30T03:10:00+01:00|41.5
weight|2026-11-29T07:05:00+01:00|82.4
body fat|2026-11-29T07:05:00+01:00|0.162
```
`key: value` lines are for today, `start|end|stage` lines are sleep, `metric|date|value` lines keep their own date. German and English date formats are read too. Step-by-step instructions are in `SETUP_GUIDE.md`.

**Caveats**
- **Use the Home Screen icon.** As far as I know, iOS keeps the installed app's data separate from the same page in a Safari tab, and a link from a Shortcut opens Safari – which is why the Shortcuts copy instead of opening a link.
- **Locked phone:** Apple Health data is usually locked while the iPhone is locked, so a Shortcut automation on a locked phone may return no values (empty values are ignored).
- **Safari storage clean-up:** Safari can delete script-written storage after 7 days of Safari use without visiting the site; Home Screen apps count their own days of use. → Use the Home Screen app and **export a JSON backup about monthly**. Deleting the Home Screen app also deletes its data.

---

## 7. Flexible historic import

One **📂 Import file(s)** button handles everything – **one file or many at once**:

```
files ─► decode (UTF-8 / UTF-16 LE/BE with or without BOM / Windows-1252)
      ─► detect: app backup │ Health JSON │ export.xml │ Shortcut text │ any JSON │ CSV/TSV/;/|
      ─► many files: health files combined into one import, files with the same
               columns merged into one column check; unusable files listed as skipped
      ─► table: skip title lines, detect header row (or none), "sep=;" support,
               wide "Set 1 Reps / Set 1 Weight…" → rows, long "date/metric/value" → pivot,
               nested JSON (workouts[].exercises[].sets[]) → flattened rows
      ─► semantic column matching (≈ 32 target fields incl. body weight & body fat,
               EN/DE + ES/FR/IT terms, camelCase/snake_case, fuzzy) × value-type check
      ─► review screen: field per column, confidence %, samples, live preview, warnings;
               unmatched columns kept as "extra info"
      ─► normalise: dates (ISO, D.M.Y, M/D/Y, month names EN/DE, Unix, Excel serial),
               "1.234,5" vs "1,234.5", lb→kg, plates, body fat 0.162 → 16.2 %,
               durations (90 s, 1:30, 1h 5m, 7 Std. 25 Min., PT1H5M), km/m/mi, "3x10 @ 50kg"
      ─► exercise names: aliases + fuzzy matching ("Bench Press (Barbell)" = "Barbell Bench Press")
      ─► merge (duplicates skipped) or replace; routines synced
      ─► learn: column matching saved per layout; name matches saved as aliases
      ─► undo: snapshot before every import ("↩️ Undo last import")
```

**Limits:** `export.xml` any size; other files up to 150 MB each; any number of files.
**A CSV with only date + weight (+ body fat)** – e.g. from a smart scale app – is recognised as body data, not as a workout log.

**Tested with:** GymBook logs and exercises, German semicolon UTF-16 CSV, Strong, Hevy, wide "Set N" format in lbs with US dates, free-text "3x8 @ 70kg", header-less CSV, nested JSON, long-format health CSV, German scale CSV (*Datum; Gewicht; Körperfett*), Health Auto Export JSON (incl. weight/body fat), Apple `export.xml` with iPhone + Watch overlapping sleep and lb weights, Shortcut text, v1 backups.

---

## 8. End-of-rest sounds (new)

All sounds are **generated in the app with the Web Audio API** – no sound files, so they work offline.

| Sound | Character |
|---|---|
| 🥊 Boxing ring bell (default) | three bright "ding-ding-ding" strikes |
| 🔔 Gong | deep, long ring |
| 📣 Referee whistle | short-long trill |
| 🏀 Arena buzzer | loud end-of-quarter horn |
| 🏁 Race start | beeps at 3-2-1, long tone at 0 |
| 🎵 Marimba chime | gentle rising notes |
| ⌚ Digital watch | beep-beep |
| 🗣️ Voice EN / DE | "Rest is over. Next set." / „Pause vorbei. Nächster Satz." (browser speech) |
| 🔇 None | screen flash only |

- **Options:** volume, countdown pips in the last 3 seconds, **keep the screen on during a workout** (Screen Wake Lock), mute button in the workout, ▶︎ Play sound.
- **Every rest end** also flashes the screen green and shows a message.
- **iPhone behaviour:** sound only plays while the app is open and the screen is on – iOS pauses web apps in the background. If the rest ended more than 8 seconds earlier (e.g. you were in another app), you get a message instead of a late sound. The ring/silent switch may mute it; sounds mix with music; iPhones don't let web apps vibrate. Audio is unlocked by your taps (Start, Log set, ✓), as iOS requires.

---

## 9. Testing – what was and wasn't verified

**Verified (automated, in a simulated browser):**
- all three storage modes (IndexedDB, localStorage, blocked) incl. moving old data, profiles, undo and backups
- imports of every format listed in section 7, incl. many files at once
- muscle detection (66 exercise names, library text in EN/DE), weekly hard sets, recovery tiles, muscle overrides, readiness by muscle group
- Apple Health import: identical results old vs new reader, 2/3/4/20-way splits, background path with simulated workers, fallback to the main thread, cancel, continue in background
- machine plate conversion, set timer phases and cues, TUT saving, TUT-based progression, kg history → plate targets
- every sound option against a strict audio stand-in that rejects invalid values like real browsers, countdown pips, mute, wake lock on/off
- service worker: caching, offline start, new-version notice
- body data, trends, log, goals in all statuses
- HTML escaping of imported text; the preview's own pre-flight check (scripts parse, no duplicate IDs, every button has its function)

**Not yet verified:** a real iPhone/Safari (incl. real Web Workers and the actual import speed on the phone), actually listening to the sounds, the Shortcut steps built on a phone (action names can differ by iOS version), and hosting on GitHub Pages. Please check these once after uploading.

---

## 10. Further suggestions

1. **Native wrapper** (Capacitor + HealthKit) – the only way to get automatic background HealthKit sync and a rest-end alert while the app is in the background or the screen is off.

*The readiness score, body-goal hints and forecasts are training guidance, not medical advice.*

### Sources
- Health Auto Export – JSON export format: https://help.healthyapps.dev/en/health-auto-export/export-format/ and https://help.healthyapps.dev/en/health-auto-export/export-format/health-metrics/
- Apple Health sync options (HAE, Shortcuts, full export): https://github.com/googlarz/health-skill/blob/main/references/wearable-sync.md
- Safari 7-day storage cap and Home Screen apps: https://webkit.org/blog/9521/intelligent-tracking-prevention-2-3/ · https://security.stackexchange.com/questions/227866 · https://dev.to/session_replay/safari-deletes-your-localstorage-after-seven-days-and-the-clock-is-not-the-one-you-think-3dp9
- Health Auto Export App Store listing: https://apps.apple.com/jp/app/health-auto-export-json-csv/id1115567069?l=en-US
