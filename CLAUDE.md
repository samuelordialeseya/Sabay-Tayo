# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

**Sabay Tayo?** — a branching visual novel (rainy bus ride, one stranger, five endings), built as a 2nd-year OOP course project. The same game exists twice:

1. **Desktop (JavaFX 21, Java 21, Maven)** — `src/main/java/com/sabaytayo/`. The original, and the reference implementation.
2. **Web / PWA** — `web/public/` (vanilla JS, no build step), hosted on Firebase (`sabay-tayo-game`, live at https://sabay-tayo-game.web.app). `game-data.js` is described as a "1:1 faithful port" of the Java model and script data.

**Any change to story text, choices, stat effects, ending thresholds, stage cues or asset paths must be made in both places**, or the two versions drift apart. The assets are also duplicated: `src/main/resources/assets/` (PNG/MP3) vs `web/public/assets/` (WebP/MP3).

## Commands

Desktop (needs JDK 21 + Maven):

```powershell
mvn javafx:run                 # run the game (main class com.sabaytayo.Main)
mvn compile                    # compile only
mvn -B package -DskipTests     # jar + deps copied into target/jpackage-input (used by jpackage)
```

Tests are **not JUnit** — each file in `src/test/java/com/sabaytayo/` is a standalone class with a `main()` that prints `PASS:`/`FAIL:` lines and throws `AssertionError` if anything failed. Surefire won't find them; run them directly:

```powershell
mvn test-compile
java -cp "target/classes;target/test-classes" com.sabaytayo.OutcomeClassifierTest
```

(Use `:` instead of `;` in the classpath on macOS/Linux.) New tests should follow the same `check(label, condition)` + summary pattern.

Web:

```powershell
cd web; firebase serve      # local preview of web/public
cd web; firebase deploy     # publish to Firebase Hosting
```

When changing web files, bump `SHELL` in `web/public/sw.js` (`sabay-tayo-shell-vN`) so installed PWAs pick up the new shell.

Releases: pushing a `v*` tag runs `.github/workflows/release.yml`, which builds a Windows `.exe` + portable zip and a macOS `.dmg` via `jpackage` and attaches them to a GitHub Release. The icon comes from `src/main/resources/assets/ui/app_icon.png`.

## Desktop architecture

**Flow:** `Main` → `GameApplication` (the JavaFX `Application`; owns the stage, all audio — BGM, rain ambience, SFX, voice-over — fade transitions, and the `Player`/`Stranger`) swaps between three views: `StartView` (name + pronouns) → `EncounterView` (the game loop, ~2.2k lines) → `EndingView`.

**Story model:**
- `Encounter` builds the whole scene graph in code (`buildSceneGraph()`): a `HashMap<String, Scene>` keyed `S01`…`S08` with lanes `S04A/B/C`, `S05A/B`, `S06A/B`. There is no external script file — dialogue lives here as strings.
- After the S04 beat, `getMomentumBranch()` picks the Warm (`S05A`) or Cold (`S05B`) lane by Momentum sign.
- `prepareFinalScene(stats)` rebuilds `S08` just before entering it, into one of three variants (`STANDARD`, `LOVERS`, `BLOCKED`) based on `LoverOutcome`/`BlockedOutcome.meetsStatThresholds`. It also sets ending flags (`rodeToLucena`, `strangerWalkedOut`) that the classifier depends on.
- `Scene` holds raw dialogue lines + `DialogueChoice`s; `getAvailableChoices(Momentum)` filters by `minMomentum`.
- `DialogueChoice` subclasses (`Sincere`, `Blunt`, `Sarcastic`, `Flirty`, `Continue`) each override `applyEffect(RelationshipStats, Momentum)` and `getReaction(Momentum)` — stat logic lives in the subclass, not the view. One-off behavior is done with anonymous subclasses inline in `Encounter`.
- `RelationshipStats` (Trust / Attraction / Respect / Annoyance, clamped 0–100, plus ending flags) and `Momentum` (whose multiplier scales stat gains).
- `OutcomeClassifier.classify()` checks `Outcome` subclasses in **priority order** (Blocked beats Rival, Lover beats BestFriend, Acquaintance is the fallback). Each `Outcome` also supplies its ending CG, badge and BGM paths.

**Script line conventions** (parsed by `DialogueBeat.fromLine`): a line starting with `You: `, `Stranger: ` or `Conductor: ` is speech; anything else is narration. Reactions get split into speech/narration beats by `DialogueBeat.splitReaction` (parenthesized text = narration).

**Text tokens** (`ScriptFormatter` / `TextFormatter`): `{player}`, `{seatmate}`, player pronouns `{they}/{them}/{their}` (and capitalized), stranger pronouns `{s_they}/{s_them}/{s_their}` and `{S_they}`… `Player.validateName` throws `InvalidNameException` on `{`/`}` to block token injection. `ScriptFormatter.hasUnresolvedTokens` catches leftovers.

**Presentation:** `StageCue` is the big lookup table that maps `(sceneId, beatIndex, momentum, s08Variant)` → background/CG, camera angle, character moods, effects, SFX, and voice-over file path (`resolveSceneVoicePath`, `resolveChoice*VoicePath`). Changing the number or order of lines in a scene shifts beat indices, so the matching `StageCue` entries and VO mappings must be updated with it. `SpriteSet` maps moods to sprite files (earphone variants for certain scenes via `StageCue.isEarphoneScene`); `ImageLoader` loads them; `Typewriter` animates text.

Existing tests (`EncounterGraphTest`, `StageCueTest`, `OutcomeClassifierTest`, etc.) check graph reachability, cue/VO resolution, and ending thresholds — run them after touching the story or thresholds.

## Web architecture

- `game-data.js` exposes `window.SabayData`: pronouns, asset path tables, scenes, sprite/stage-cue data, outcomes — the JS mirror of `Encounter`, `StageCue`, `SpriteSet` and the `Outcome` classes.
- `app.js` is the engine (an IIFE reading `window.SabayData`): a Web Audio mixer (`AudioEngine`, with volume prefs in localStorage and voice ducking), the views, and the game loop.
- `sw.js` caches the app shell (versioned) and assets (cache-first); `firebase.json` serves `/assets/**` as immutable and `sw.js` as no-cache.

## Project notes

- The README's OOP-pillars table and UML (also the `SabayTayo_UML_Class_Diagram*.pdf/png` files) describe the class design for grading. If a change alters the class structure, those may need updating too.
- `target/` and `release/` are build output (gitignored).
