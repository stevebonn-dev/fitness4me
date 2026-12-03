# Fitness4Me – Setup Guide

**Time needed:** ~5 min for the app, ~10 min for the morning Shortcut, ~5 min each for the optional history and workout Shortcuts.
**You need:** a GitHub account, an iPhone with the *Shortcuts* and *Health* apps (both built in).

---

## 0. What's in the folder

| File | What it is |
|---|---|
| `index.html` | The whole app (all code, no internet needed after the first visit) |
| `sw.js` | Makes the app work offline and notices new versions – you never edit it |
| `manifest.webmanifest` | Name, colours and icon for "Add to Home Screen" |
| `icons/` | App icons (4 PNG files) |
| `SETUP_GUIDE.md` | This guide (optional to upload) |

---

## 1. Put the app on GitHub Pages (once)

1. On github.com: **+ → New repository** → name `fitness4me` → **Public** → *Create repository*.
   *Public means the app's code is visible – your training and health data never leaves your phone.*
2. In the new repository: **Add file → Upload files** → drag in the **contents** of the folder (`index.html`, `sw.js`, `manifest.webmanifest` and the `icons` folder) → **Commit changes**.
3. **Settings → Pages** → *Source: Deploy from a branch* → Branch **main**, folder **/ (root)** → **Save**.
4. After about a minute the app is live at
   `https://<your-github-name>.github.io/fitness4me/`
   (for example `https://stevebonn-dev.github.io/fitness4me/`).

> If you already host another app on the same `github.io` address (e.g. a dashboard), that's fine – each app keeps its own data and offline cache.

---

## 2. Install it on the iPhone (works offline)

1. Open the address in **Safari** → **Share** button → **Add to Home Screen** → **Add**.
2. Open the app **from the new Home Screen icon** once while you're online.
3. Check **Settings → 📲 Install & Offline**: it should say *Running as installed app* and *Works offline*.
   **Settings → 📥 Import & Backup** should say *Saved on this device in IndexedDB*.

**Always use the Home Screen icon.** As far as I know, iOS keeps the installed app's data separate from the same page opened in a Safari tab, so data entered in Safari won't show in the app (and vice versa).

---

## 3. Move your existing data (if you used an earlier version)

- **Same address as before:** nothing to do – the app moves the old data to the new storage automatically on first start.
- **Different address/device** (e.g. you opened the file locally before): in the old version **Settings → 📤 Export JSON backup** → save to *Files*. In the new app **Settings → 📂 Import file… → choose the backup → Merge**.

---

## 4. Shortcut 1 – "F4M Morning Health" (daily HRV, resting HR, sleep)

**What it does:** reads last night's sleep, HRV and resting heart rate from Apple Health and copies them. You open Fitness4Me and tap **📋 Paste from Shortcut**. That's two taps every morning.

German action names are in brackets as a guide – they can differ slightly between iOS versions.

### Build it

Open **Shortcuts → +** and name the shortcut **F4M Morning Health**. Add these actions in order:

**HRV**
1. **Find Health Samples** *(Health-Stichproben suchen)*
   - Type: **Heart Rate Variability** *(Herzfrequenzvariabilität)*
   - **Add Filter:** *Start Date* – *is in the last* – **1 day**
2. **Get Details of Health Sample** *(Details von Health-Stichprobe abrufen)* → **Value** *(Wert)*
3. **Calculate Statistics** *(Statistik berechnen)* → **Average** *(Durchschnitt)*
4. **Set Variable** *(Variable konfigurieren)* → name it **HRV**

**Resting heart rate**
5. **Find Health Samples** → Type: **Resting Heart Rate** *(Ruheherzfrequenz)*, filter *Start Date is in the last 1 day*, **Sort by** Start Date, **Order** Latest First, **Limit** on → **1**
6. **Get Details of Health Sample** → **Value**
7. **Set Variable** → **RHR**

**Sleep**
8. **Find Health Samples** → Type: **Sleep Analysis** *(Schlafanalyse)*, filter *Start Date is in the last 1 day*
   (no other filter needed – the app ignores "In Bed" and "Awake" and removes overlaps between iPhone and Watch.)
9. **Repeat with Each** *(Mit jedem wiederholen)* – set it to the sleep samples from step 8
10. Inside the repeat, add a **Text** action and build this line:
    `Repeat Item › Start Date` **|** `Repeat Item › End Date` **|** `Repeat Item › Value`
    - Tap into the text field → choose the variable **Repeat Item** *(Wiederholungsobjekt)* → tap the blue token → pick **Start Date** *(Startdatum)* → **Date Format: ISO 8601** and switch on **Include ISO 8601 Time**.
    - Type a vertical bar `|`, then do the same for **End Date** *(Enddatum)*, another `|`, then **Repeat Item › Value**.
11. *(End Repeat is added automatically.)*
12. **Combine Text** *(Text kombinieren)* → **Repeat Results** *(Wiederholungsergebnisse)* with **New Lines** *(Neue Zeilen)*

**Output**
13. **Text** – type exactly this, inserting the variables where shown:
    ```
    F4M health
    hrv: [HRV]
    rhr: [RHR]
    sleep segments:
    [Combined Text]
    ```
14. **Copy to Clipboard** *(In Zwischenablage kopieren)*
15. **Show Notification** *(Mitteilung anzeigen)* → `Health data copied – open Fitness4Me and tap Paste from Shortcut`

### First run
- Tap ▶︎. iOS asks for permission to read Heart Rate Variability, Resting Heart Rate and Sleep → **Allow**.
- Open Fitness4Me → **Home → 📋 Paste from Shortcut** → iOS shows a small **Paste** bubble → tap it.
- A message shows what was imported, e.g. *2026-12-03 imported: HRV 54.2 ms · sleep 7.4 h · resting HR 52*.

The copied text looks like this (you can paste such text into the app's paste box to test without the Shortcut):
```
F4M health
hrv: 54.2
rhr: 52
sleep segments:
2026-12-02T23:10:00+01:00|2026-12-03T03:00:00+01:00|Core
2026-12-03T03:00:00+01:00|2026-12-03T03:12:00+01:00|Awake
2026-12-03T03:12:00+01:00|2026-12-03T06:45:00+01:00|REM
```
If you forget to switch on ISO 8601, normal date formats such as `03.12.2026, 06:45` or `Dec 3, 2026 at 6:45 AM` are read too.

### Make it one tap
- **Home Screen:** in the shortcut's details → **Add to Home Screen** – put it next to the Fitness4Me icon.
- **Back Tap:** Settings → Accessibility → Touch → **Back Tap** → Double Tap → *F4M Morning Health*.
- **Action Button** (iPhone 15 Pro and newer): Settings → Action Button → Shortcut.

### Automation (optional)
**Shortcuts → Automation → + → Time of Day** (e.g. 07:30, daily) or **Alarm → Is Stopped** → **Run Immediately** → choose *F4M Morning Health*.
⚠️ Apple Health data is usually locked while the iPhone is locked, so a run on a locked phone may return no values. Empty values are ignored by the app (nothing gets overwritten), but for reliable results run the Shortcut after unlocking (Back Tap or Home Screen icon).

### Optional: weight and body fat from a smart scale
You can type weight and body fat in the **❤️ Health** tab. If a scale (Withings, Eufy, Renpho …) already writes them to Apple Health, add this inside the Shortcut before step 13:
1. **Find Health Samples** → **Body Mass** *(Gewicht)*, filter *Start Date is in the last 7 days*, Sort *Start Date*, *Latest First*, Limit **1** → **Text**: `weight|[Health Samples › Start Date (ISO 8601)]|[Health Samples › Value]` → **Set Variable** **WEIGHTLINE**
2. The same for **Body Fat Percentage** *(Körperfettanteil)* with `body fat|…|…` → **BFLINE**
3. Add `[WEIGHTLINE]` and `[BFLINE]` as extra lines at the end of the Text in step 13.

Each line carries its own measurement date, so a weigh-in from three days ago is saved on that day, not today.

### Variant: fully automatic, but only for Safari use
Replace steps 14–15 with **URL Encode** *(URL-Kodierung)* (the Text from step 13) → **Text** `https://<your-github-name>.github.io/fitness4me/#health?text=[URL Encoded Text]` → **Open URLs** *(URLs öffnen)*.
This opens the app and saves the values straight away. On iPhone the link opens in **Safari**, not in the Home Screen app, so only use this variant if you use Fitness4Me in Safari or on a computer.

---

## 4b. Shortcut – "F4M Health History" (import HRV history without the big export)

**What it does:** copies the last 90 days of HRV (optionally also resting HR, weight and body fat) so the app has your HRV baseline right away. Run it once, or whenever you like – duplicates are simply overwritten.

1. **Shortcuts → +** → name it **F4M Health History**.
2. **Find Health Samples** → **Heart Rate Variability**, filter *Start Date is in the last 90 days* (no limit).
3. **Repeat with Each** → inside: **Text** `hrv|[Repeat Item › Start Date]|[Repeat Item › Value]` (Start Date as **ISO 8601** with time, as in step 10 above).
4. **Combine Text** → *Repeat Results* with *New Lines* → **Set Variable** **HRVLINES**
5. *Optional:* repeat steps 2–4 for **Resting Heart Rate** (`rhr|…|…` → **RHRLINES**), **Body Mass** (`weight|…|…` → **WEIGHTLINES**) and **Body Fat Percentage** (`body fat|…|…` → **BFLINES**).
6. **Text**:
   ```
   F4M health
   [HRVLINES]
   [RHRLINES]
   [WEIGHTLINES]
   [BFLINES]
   ```
   (leave out the variables you didn't create)
7. **Copy to Clipboard** → **Show Notification** `History copied – tap Paste from Shortcut in Fitness4Me`.

In the app: **❤️ Health → 📋 Paste from Shortcut**. Several readings on the same day are averaged. The copied text looks like this:
```
F4M health
hrv|2026-11-30T03:10:00+01:00|41.5
hrv|2026-12-01T03:20:00+01:00|52
weight|2026-11-29T07:05:00+01:00|82.4
body fat|2026-11-29T07:05:00+01:00|0.162
```
Body fat may come as `0.162` or `16.2` – both are read as 16.2 %. Weight in lb is converted to kg.

---

## 5. Shortcut 2 – "Log Strength Workout" (optional: finished workouts → Apple Health)

**What it does:** after *Finish Workout* the app hands the workout (name, start time, minutes, strength/cardio) to this Shortcut, which saves it in Apple Health and on the Watch rings.

1. **Shortcuts → +** → name it exactly **Log Strength Workout**.
2. Tap the top row **Receive … input** and choose **Text** (if there's no input: *Continue*).
3. **Get Dictionary from Input** *(Wörterbuch aus Eingabe abrufen)* → *Shortcut Input*
4. **Get Dictionary Value** *(Wörterbuchwert abrufen)* → Key **`start`** → **Get Dates from Input** *(Datumsangaben aus Eingabe abrufen)* → **Set Variable** **Start**
5. **Get Dictionary Value** → Key **`minutes`** → **Set Variable** **Minutes**
6. **Get Dictionary Value** → Key **`type`** → **If** *(Wenn)* **is** `cardio`
   - **Log Workout** *(Training protokollieren)* → Type **Mixed Cardio**, Start **Start**, Duration **Minutes** min
   - **Otherwise** *(Sonst)* → **Log Workout** → Type **Traditional Strength Training**, Start **Start**, Duration **Minutes** min
   - **End If**
7. **Show Notification** → `Workout saved to Apple Health`

**In the app:** Settings → *🎯 Training & Recovery Settings* → field **Apple Shortcut name** → `Log Strength Workout`.
After *Finish Workout* the app asks *Log this workout to Apple Health?*. Older workouts: **History → Details → 🍎 Log to Health**. The first run asks for permission to write workouts. Switch back to Fitness4Me afterwards.

The app sends this text to the Shortcut (useful if a field doesn't match):
```
{"name":"Heavy Duty A","type":"strength","minutes":42,"start":"2026-12-03 18:30","startISO":"2026-12-03T17:30:00.000Z","endISO":"2026-12-03T18:12:00.000Z"}
```
*If your iOS version doesn't offer "Log Workout", the rest of the app works without this Shortcut.*

To avoid duplicates, strength workouts are skipped when you later import from Apple Health; cardio workouts (runs, rides, walks) are imported.

---

## 5b. Rest timer sound

**Settings → 🔔 Rest Timer & Sound**: pick the end-of-rest sound, volume, *countdown pips* in the last 3 seconds and *keep the screen on during a workout*. Changing the sound plays it once; **▶︎ Play sound** tests it. During a workout the **🔔** button next to the workout name mutes or unmutes it.

| Sound | Character |
|---|---|
| 🥊 Boxing ring bell | three bright "ding-ding-ding" strikes (default) |
| 🔔 Gong | deep, calm, long ring |
| 📣 Referee whistle | short-long trill, cuts through gym noise |
| 🏀 Arena buzzer | loud end-of-quarter horn |
| 🏁 Race start | beep at 3-2-1, long high tone at 0 |
| 🎵 Marimba chime | gentle rising notes |
| ⌚ Digital watch | classic beep-beep |
| 🗣️ Voice (EN / DE) | "Rest is over. Next set." / „Pause vorbei. Nächster Satz." |
| 🔇 None | green screen flash only |

All sounds are generated inside the app – no sound files, so they also work offline. Every rest end also flashes the screen green and shows a message.

**iPhone notes**
- The sound plays while Fitness4Me is open and the screen is on. Leave **Keep the screen on during a workout** enabled; if the screen still turns off, set *Settings → Display & Brightness → Auto-Lock* to 2–5 min. If the app was in the background, you get a message instead of a late sound.
- If you hear nothing: check the ring/silent switch and the volume buttons, then **▶︎ Play sound** once.
- Sounds mix with your music (Spotify, Apple Music) and play through AirPods.
- iPhones don't allow web apps to vibrate.

---

## 5c. Machine weights & time under tension

**Machine weights** – tap **⚙️** on an exercise (in the workout, in the routine editor, or in Strength Analytics) and enter **kg per plate** (optionally *extra kg at 0 plates*, e.g. the weight of the arm or a counterbalance as a negative number). Then:
- the kg value appears next to the plates in each set, in the target and in History,
- Strength Analytics combines plate and kg sessions in one kg chart,
- older kg logs (e.g. from GymBook) are converted into plates for today's target.

If a machine's plates aren't all the same weight, enter the average.

**Time under tension (TUT)** – *Settings → 🎯 Training & Recovery → ⏱ Time under tension*:
- **Default tempo 4-2-4** (Mentzer: 4 s up, 2 s hold in the contracted position, 4 s down). Change it there, or per exercise via ⚙️.
- **TUT target** = your rep range × seconds per rep, e.g. 6–10 reps × 10 s = **60–100 s**.
- **Tempo cues:** beep at each phase (default), also tick every second, or off.

**During a set**
1. Tap **▶ Start set** on the exercise – the screen shows the time, the rep and the phase (*Up / Hold / Down* with a countdown), with a beep at each phase change.
2. At positive failure tap **■ Stop – save TUT**. The seconds are saved on that set, the set is ticked ✓ and the rest timer starts.
3. Adjust the **reps** if needed. You can also tap **⏱ TUT** under any set to type the seconds (e.g. 75 or 1:15).

**Progression:** reach the top of the TUT target or the rep range → the target box suggests **one more plate** next time; otherwise beat last time by one rep or a few seconds.

---

## 5d. Muscle recovery & weekly sets

**Home → 💪 Muscle recovery & volume** shows two things:

- **Recovery tiles** for 13 muscle groups – days since each was last trained directly, compared with your minimum rest (*Settings → Min. rest days*, default 4):
  🔴 *Recovering* (less than half the rest) · 🟡 *Almost* · 🟢 *Ready* · 🔵 *Overdue* (more than 14 days) · grey *Not trained*. Muscles worked by the routine selected on Home are outlined; "indirect" shows when a muscle last worked as a helper (e.g. triceps on the chest press).
- **Hard sets per week** for the last 8 weeks as a heat map, plus the 4-week average. Warm-ups don't count; a secondary muscle counts ½ set.

Muscles are detected from your exercise library and from the exercise name (English and German, e.g. *Beinpresse → Quads*). If an exercise appears under **❓ No muscles known**, tap it – or tap **⚙️** on any exercise – and choose: tap a muscle once for **primary**, twice for **secondary (½ set)**, a third time to remove it. **Use automatic** goes back to the detected muscles.

The Recovery Advisor uses the same muscle groups, so *Pec Deck* and *Butterfly* now count as the same chest training.

---

## 6. Import your history (once)

**a) Apple Health – everything since you got the iPhone/Watch** (HRV, sleep, resting HR, weight, body fat, cardio workouts)
1. Health app → profile picture (top right) → **Export All Health Data** → *Export* → save to **Files**.
2. In Files, tap **export.zip** to unzip it.
3. Fitness4Me → **📂 Import file(s)** → open the `apple_health_export` folder → **export.xml**.
4. Choose a period (*Last 12 months* is a good start) and whether to include cardio workouts → **▶ Start**.
5. The app reads the file **in the background, on several processor cores at once** for large files, and shows MB read, time left and what it has found so far. Tap **Continue in background** to keep using the app – a green bar at the top shows the progress, and the review screen opens when it's done. **Cancel** stops it; nothing is saved until you confirm the import.

The file can be any size (it is read piece by piece) and the screen stays on while it runs. Only HRV, sleep, resting heart rate, weight, body fat and cardio workouts are kept, which is a tiny fraction of the file. In a browser without background reading (e.g. private mode) it runs on the main thread instead – same result, just slower.

*Tip for very large exports:* you can do the import on a computer, then **Export JSON backup** there and import that much smaller backup on the iPhone (**Merge**).

**b) Health Auto Export app** – select **many JSON files at once** (e.g. a year of daily exports); they're combined into one import.

**c) Old training logs** (GymBook, Strong, Hevy, any CSV/TSV/JSON) – select several files at once. Files with the same column layout are merged into one import with one column check.

---

## 7. How much data fits?

| Data | Size in the app |
|---|---|
| 1 day of HRV + sleep + resting HR | ≈ 100 bytes → **10 years ≈ 0.4 MB** |
| 1 workout (6 exercises, 2–3 sets) | ≈ 1–2 KB → **1,000 workouts ≈ 1–2 MB** |
| Storage available (IndexedDB) | usually hundreds of MB or more, depending on free space – far more than the app will ever need |
| Import limits | Apple `export.xml`: any size · other files: up to 150 MB each · any number of files at once |

The previous version used *localStorage* (≈5 MB in total, and every import's undo copy doubled the usage). The new version uses **IndexedDB**, which is built into every browser and needs nothing extra on GitHub. Settings shows how much space is used.

---

## 8. Updating the app later

Upload the new `index.html` to the repository (**Add file → Upload files**, same name, *Commit*). The next time you open the app it shows **"A new version of the app was downloaded – Reload"**. Your data isn't touched.

---

## 9. Backups

Your data lives only on the device. **Deleting the Home Screen app also deletes its data.**

1. The app reminds you with a **💾 Time for a backup** banner on Home – by default **monthly**, and only when something new was logged since the last backup. Change it in **Settings → 📥 Import & Backup → Backup reminder** (Off, Weekly, Every 2 weeks, Monthly). **Later** hides the banner for 3 days.
2. Tap **📤 Back up now** (or **Settings → 📤 Export JSON backup**). On iPhone the **Share sheet** opens → **Save to Files** → **iCloud Drive** → e.g. a folder *Fitness4Me* → **Save**. On a computer the file is downloaded.
3. **Restore:** Settings → 📂 Import file… → choose the backup → **Merge** or **Replace**.

Each profile is backed up separately – switch profile and back up again if you use several. Settings shows the date of your last backup.

---

## 10. Troubleshooting

| Problem | Fix |
|---|---|
| No sound at the end of a rest | Check the silent switch and volume; Settings → 🔔 → ▶︎ Play sound; make sure 🔔 isn't muted in the workout; keep the app open with the screen on |
| The screen turns off during rest | Enable *Keep the screen on during a workout*; otherwise raise iPhone Auto-Lock to 2–5 min |
| Weight/body fat show on the wrong day | Use the sample-line format (`weight|date|value`) so each reading keeps its own date |
| "Paste from Shortcut" opens an empty box | The clipboard was empty or iOS blocked the paste – run the Shortcut again, then tap *Paste* in the bubble |
| HRV or RHR is empty | No reading in the last 24 h (the Watch records HRV mostly at night), or the phone was locked when the Shortcut ran |
| Sleep looks too short/long | Check that the Text in step 10 contains Start Date, End Date and Value separated by `|` |
| Data missing after opening the app | You opened it in Safari instead of the Home Screen icon (separate storage), or from a different address |
| No "Works offline" in Settings | Open the app once from its `https://…github.io` address while online |
| The Shortcut name isn't found | The name in Settings must match the Shortcut name exactly |
| "Storage is not available here" | Private browsing or a preview window – open the app normally |
| kg next to the plates looks wrong | ⚙️ on the exercise → check kg per plate and extra kg |
| No beeps during a set | Settings → Tempo cues isn't Off; the 🔔 in the workout isn't muted; app open with screen on |
| An exercise counts for the wrong muscles | ⚙️ on the exercise → tap the muscle chips (primary / secondary / off) |
| Apple Health import is slow | Choose a shorter period (e.g. 12 months) and leave the screen on; other apps in the background slow it down |
| No Share sheet when backing up | Your browser can't share files – the backup is downloaded instead (Files → Downloads); move it to iCloud Drive |
