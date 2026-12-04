<p align="center">
  <img src="assets/readme/title_card.gif" alt="Sabay Tayo? — Title Card" width="100%" />
</p>

<h1 align="center">Sabay Tayo?</h1>

<p align="center">
  <em>A rainy evening. A stranger. One bus ride that could change everything.</em>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Java-21-ED8B00?style=flat-square&logo=openjdk&logoColor=white" alt="Java 21" />
  <img src="https://img.shields.io/badge/JavaFX-21.0.5-0078D7?style=flat-square&logo=java&logoColor=white" alt="JavaFX" />
  <img src="https://img.shields.io/badge/Maven-Build-C71A36?style=flat-square&logo=apachemaven&logoColor=white" alt="Maven" />
  <img src="https://img.shields.io/badge/Visual%20Novel-OOP%20Project-7C3AED?style=flat-square" alt="Visual Novel" />
  <img src="https://img.shields.io/badge/Platform-Windows%20%7C%20macOS-333333?style=flat-square" alt="Platform" />
</p>

---

## 🌧️ About the Game

> *It's 8:47 PM. The rain hasn't let up since afternoon.*
> *You're on the last express bus home — earphones in, eyes forward.*
> *Then someone sits beside you.*

**Sabay Tayo?** is a branching JavaFX visual novel set on a rainy evening commute somewhere in the Philippines. Your dialogue choices quietly sculpt five hidden relationship stats across a 12-scene Two-Lane Dialogue Graph. One wrong word and she's gone. One right one, and maybe — just maybe — you don't ride home alone.

---

## ✨ Features

| | Feature | Detail |
|:---:|---|---|
| 🎭 | **Customization** | Set your name and pronouns (He/Him · She/Her · They/Them) for both characters |
| 🌿 | **Branching Graph** | 12 scenes — Two-Lane Dialogue Graph with Warm & Cold routes |
| 💬 | **Dialogue Styles** | Sincere · Blunt · Sarcastic · Flirty · Continue |
| 📊 | **Relationship Stats** | Trust · Attraction · Respect · Annoyance · Momentum |
| 🎬 | **Event CGs** | 8 event CGs + 5 ending CGs + per-beat character expressions |
| 🎵 | **Full Score** | Per-ending BGM · rain-bus ambient loop · voice acting (VO) |
| 🏆 | **Five Endings** | Lovers · Best Friends · Rivals · Blocked · Acquaintances |

---

## 📊 The Relationship Stats System

Every choice you make shifts five hidden stats. There's no health bar — just the quiet weight of words.

| Stat | What It Measures | Raised By | Lowered By |
|---|---|---|---|
| 💙 **Trust** | Honesty & vulnerability | Sincere choices | Blunt deflections |
| 💗 **Attraction** | Romantic tension | Flirty choices | Cold distance |
| 🤝 **Respect** | Mutual regard | Thoughtful replies | Dismissive tone |
| 😤 **Annoyance** | Her patience with you | Rude / awkward moments | *(can't unsay things)* |
| ⚡ **Momentum** | Conversation energy | Keeping things alive | Silence / topic drops |

---

## 🗺️ Scene Graph

The full 12-scene Two-Lane Dialogue Graph — from boarding to the final stop.

```mermaid
flowchart TD
    S01["🚌 S01 — Boarding the Bus"] --> S02["💬 S02 — First Words"]
    S02 --> S03["⚡ S03 — The Sudden Brake"]
    S03 --> S04A["😳 S04A — She Lands on You"]
    S03 --> S04B["😬 S04B — Awkward Recovery"]
    S03 --> S04C["😶 S04C — Dead Silence"]
    S04A --> S05A["🌸 Warm Lane"]
    S04B --> S05A
    S04B --> S05B["🌧️ Cold Lane"]
    S04C --> S05B
    S05A --> S06A["✨ S06A — Warmth Deepens"]
    S05B --> S06B["❄️ S06B — Distance Grows"]
    S06A --> S07["🛑 S07 — Last Stop Approaches"]
    S06B --> S07
    S07 --> S08["🏁 S08 — Ending Resolution"]
    S08 --> E1["❤️ Lovers"]
    S08 --> E2["🤝 Best Friends"]
    S08 --> E3["⚔️ Rivals"]
    S08 --> E4["🚫 Blocked"]
    S08 --> E5["👋 Acquaintances"]
```

---

## 🏆 The Five Endings

<details>
<summary>Click to reveal endings — <em>spoilers inside!</em></summary>
<br>

| | Ending | How to Reach It |
|:---:|---|---|
| ❤️ | **Lovers** | High Trust + Attraction + Momentum through the Warm Lane |
| 🤝 | **Best Friends** | High Trust + Respect — the connection is real, just not romantic |
| ⚔️ | **Rivals** | High Annoyance + clashing personalities — you made an impression, just not a good one |
| 🚫 | **Blocked** | Annoyance threshold crossed — she's out before the bus stops |
| 👋 | **Acquaintances** | Neutral stats, polite strangers — the ride ends, and so do you |

</details>

---

## 🧱 OOP Principles Applied

| OOP Pillar | How It's Used in Sabay Tayo? |
|---|---|
| **Encapsulation** | `RelationshipStats`, `Momentum`, `Player`, `Stranger`, `Scene`, and `Encounter` — `private` fields (such as `values` in `RelationshipStats`) are protected from direct mutation and only modified through controlled public methods (`adjustTrust()`, `adjustAttraction()`, `adjustRespect()`, `adjustAnnoyance()`), enforced by `private int clamp(int)` (0–100), defensive copies, and unmodifiable views |
| **Inheritance** | Three `extends` hierarchies share common fields and methods without duplication: `Character` → `Player`, `Stranger` (sharing `name` and `pronouns`); `DialogueChoice` → `SincereChoice`, `BluntChoice`, `SarcasticChoice`, `FlirtyChoice`, `ContinueChoice` (sharing `text`, `nextSceneId`, `minMomentum`, and `isUnlocked(Momentum)`); `Outcome` → `LoverOutcome`, `BestFriendOutcome`, `RivalOutcome`, `BlockedOutcome`, `AcquaintanceOutcome` |
| **Polymorphism** | Each `DialogueChoice` subclass uses `@Override` on `applyEffect()` and `getReaction()` (and `ContinueChoice` overrides `isSpokenChoice()`), so `EncounterView` dispatches them directly through a `DialogueChoice` reference without `if-else` or `instanceof` chains; `OutcomeClassifier` and `EndingView` similarly dispatch `matches()` and ending media/audio hooks on `Outcome` |
| **Abstraction** | `public abstract class` contracts (`Character`, `DialogueChoice`, and `Outcome`) hide implementation details behind `abstract` methods such as `matches(RelationshipStats)`, `getEndingCgPath()`, and `getEndingBgmPath()`, while `OutcomeClassifier` evaluates `Outcome` objects without knowing each ending's internal threshold rules |
| **Custom Exceptions** | `InvalidNameException` guards player name input (including `{`/`}` token-injection checks); `SceneNotFoundException` guards scene graph navigation |

---

## 📐 UML Class Diagram

```mermaid
classDiagram
    class Pronouns {
        <<enumeration>>
        HE_HIM
        SHE_HER
        THEY_THEM
    }

    class Character {
        <<abstract>>
        -String name
        -Pronouns pronouns
        +getName() String
        +getPronouns() Pronouns
    }
    class Player {
        +validateName(String) String
    }
    class Stranger {
        -boolean nameKnown
        +isNameKnown() boolean
        +setNameKnown(boolean) void
        +getDisplayName() String
    }
    Character <|-- Player
    Character <|-- Stranger
    Character --> Pronouns

    class RelationshipStats {
        -int[] values
        -boolean exchangedInstagram
        -boolean rodeToLucena
        -boolean strangerWalkedOut
        +adjustTrust(int) void
        +adjustAttraction(int) void
        +adjustRespect(int) void
        +adjustAnnoyance(int) void
        +get(int) int
        +snapshot() int[]
        +restore(int[]) void
    }
    class Momentum {
        -int value
        +adjust(int) void
        +getValue() int
        +getMultiplier() double
        +scaleGain(int) int
    }

    class DialogueChoice {
        <<abstract>>
        -String text
        -String nextSceneId
        -String tone
        -int minMomentum
        +isUnlocked(Momentum) boolean
        +isSpokenChoice() boolean
        +applyEffect(RelationshipStats, Momentum)* void
        +getReaction(Momentum)* String
    }
    DialogueChoice <|-- SincereChoice
    DialogueChoice <|-- BluntChoice
    DialogueChoice <|-- SarcasticChoice
    DialogueChoice <|-- FlirtyChoice
    DialogueChoice <|-- ContinueChoice

    class Outcome {
        <<abstract>>
        -String title
        -String description
        -String ruleSummary
        +matches(RelationshipStats)* boolean
        +getEndingCgPath()* String
        +getBadgePath()* String
        +getEndingBgmPath()* String
        +getEndingBgmFadeInMs() int
        +isColdTone() boolean
        +playsChimeOnReveal() boolean
    }
    Outcome <|-- LoverOutcome
    Outcome <|-- BestFriendOutcome
    Outcome <|-- RivalOutcome
    Outcome <|-- BlockedOutcome
    Outcome <|-- AcquaintanceOutcome

    class OutcomeClassifier {
        -List~Outcome~ outcomes
        +classify(RelationshipStats) Outcome
    }
    class Scene {
        -String sceneId
        -List~String~ dialogueLines
        -List~DialogueChoice~ choices
        +getDialogueLines() List~String~
        +getChoices() List~DialogueChoice~
        +getAvailableChoices(Momentum) List~DialogueChoice~
    }
    class Encounter {
        -HashMap~String, Scene~ scenes
        -String currentSceneId
        -String s08Variant
        +getScene(String) Scene
        +advanceTo(String) void
        +getMomentumBranch(Momentum) String
        +prepareFinalScene(RelationshipStats) void
    }

    Encounter --> Scene
    Scene --> DialogueChoice
    DialogueChoice --> RelationshipStats
    DialogueChoice --> Momentum
    OutcomeClassifier --> RelationshipStats
    OutcomeClassifier --> Outcome
```

---

## 📁 Project Structure

```
SabayTayoFX/
├── src/
│   ├── main/
│   │   ├── java/com/sabaytayo/        ← All Java source (models, views, game logic)
│   │   └── resources/assets/
│   │       ├── AUDIO/                 ← BGM tracks, SFX, voice acting (90 VO clips)
│   │       ├── BACKGROUNDS/           ← Bus interior + rainy night backgrounds
│   │       ├── CG/                    ← 8 event CGs + 5 ending CGs
│   │       ├── CONDUCTOR/             ← Conductor cameo sprite
│   │       ├── FEM-C/                 ← Stranger's expression sprites (25 poses)
│   │       ├── MC/                    ← Player's expression sprites (10 poses)
│   │       └── ui/endings/            ← 5 ending badge cards
│   └── test/java/com/sabaytayo/      ← 7 automated Java test suites (186+ checks)
└── pom.xml                            ← Maven build configuration
```

---

## 🚀 Play Now & How to Run

### 📱 Play Instantly on Mobile or Browser (PWA)
Play **Sabay Tayo?** directly on your phone (iOS Safari / Android Chrome) or desktop browser — no installation required:
- **Live Web / Mobile PWA:** [https://sabay-tayo-game.web.app](https://sabay-tayo-game.web.app)
- *Tip:* Tap **"Add to Home Screen"** (iOS) or **"Install App"** (Android/Desktop) to launch it full-screen like a native app.

### 🪟 Play on Windows PC (`.exe` — No Java Required)
1. Go to the **[GitHub Releases](https://github.com/samuelordialeseya/Sabay-Tayo/releases)** page.
2. Download `SabayTayo-Windows-Portable.zip` (or the `.exe` installer).
3. Extract and double-click **`SabayTayo.exe`** to play immediately — Java 21 & JavaFX are bundled inside.

### 💻 Run From Source (Developers / Grading)
- **Java 21** (JDK 21)
- **Maven 3.x** *(or VS Code / IntelliJ IDEA with Java + Maven extensions)*

<details>
<summary>🪟 Windows — PowerShell / CMD</summary>

```powershell
git clone https://github.com/samuelordialeseya/Sabay-Tayo.git
cd Sabay-Tayo
mvn javafx:run
```

> No `mvn` in PATH? Open the folder in **VS Code** or **IntelliJ**, go to the Maven panel → `SabayTayoFX` → `Plugins` → `javafx` → `javafx:run`.

</details>

<details>
<summary>🍎 macOS — Terminal</summary>

```bash
brew install openjdk@21 maven
git clone https://github.com/samuelordialeseya/Sabay-Tayo.git
cd Sabay-Tayo
mvn javafx:run
```

> Or open in VS Code / IntelliJ and run `javafx:run` from the Maven panel.

</details>

---

## 📸 Screenshots & Highlights

<table>
  <tr>
    <td><img src="assets/readme/screenshots/cg_boarding_seat.png" alt="Boarding Scene" /></td>
    <td><img src="assets/readme/screenshots/cg_sudden_brake.png" alt="The Sudden Brake" /></td>
    <td><img src="assets/readme/screenshots/cg_warm_earphone_smile.png" alt="Warm Moment" /></td>
  </tr>
  <tr>
    <td align="center"><sub>Boarding Scene</sub></td>
    <td align="center"><sub>The Sudden Brake ⚡</sub></td>
    <td align="center"><sub>Warm Earphone Moment 🎧</sub></td>
  </tr>
  <tr>
    <td><img src="assets/readme/screenshots/cg_ending_lovers.png" alt="Lovers Ending" /></td>
    <td><img src="assets/readme/screenshots/cg_ending_blocked.png" alt="Blocked Ending" /></td>
    <td><img src="assets/readme/screenshots/cg_rainy_window_quiet.png" alt="Rainy Window" /></td>
  </tr>
  <tr>
    <td align="center"><sub>❤️ Lovers Ending</sub></td>
    <td align="center"><sub>🚫 Blocked Ending</sub></td>
    <td align="center"><sub>🌧️ The Quiet Ride</sub></td>
  </tr>
</table>

---

## 👥 Team Members

| Name | Role |
|---|---|
| **Lianne Jade B. Magtaas** | Game Design · Dialogue Writing · UI/UX |
| **Samuel P. Ordiales** | Lead Developer · Architecture · JavaFX |
| **Danica H. Ramirez** | Asset Production · Story · QA Testing |

---

## 🙏 Acknowledgments

- **Course Instructor — Ma'am Fatima Marie Agdon**
  - *Thank you, Ma'am Fatima Marie Agdon, for your guidance, patience, and support throughout our Object-Oriented Programming course. Everything we learned in your class — from encapsulation and inheritance to polymorphism and clean system design — made building* **Sabay Tayo?** *possible.*
- **Music** — Kevin MacLeod ([incompetech.com](https://incompetech.com)), licensed under [Creative Commons: By Attribution 4.0](http://creativecommons.org/licenses/by/4.0/)
  - *Evening Fall – Piano*, *I Can Feel it Coming*, *Clear Air*, *Montauk Point*, *Past Sadness*, *Loopster*, *Immersed*, *Somewhere Sunny*
- **Additional Tracks** — [*Closer*](https://www.youtube.com/watch?v=IdZEv52a1ig) by GEHLEE (Universal Records Philippines) & [*Closer (Acoustic)*](https://www.youtube.com/watch?v=cB_mzZaa9Io) (GEHLEE — Acoustic Karaoke)
- **Framework** — [OpenJFX / JavaFX 21](https://openjfx.io)
- **Build Tool** — [Apache Maven](https://maven.apache.org)
- **CG Art & Character Sprites** — All artwork generated with [Google Gemini](https://gemini.google.com) and [ChatGPT](https://chatgpt.com) (DALL·E)
- **AI-Assisted Development** — [Antigravity](https://antigravity.google) assisted with UI styling and layout; core game logic and OOP architecture were hand-coded by the team
- **Voice Acting** — Recorded and produced for the project

---

## 💌 Thank You

> *Thanks for checking out* **Sabay Tayo?** *— a small story about the conversations we almost didn't have,*
> *built with Java, way too many MP3s, and a genuine love for Philippine commute culture.*
> *We hope at least one ending made you smile.* 🌧️

<br/>

<p align="center">
  Built with ☕ and a lot of bus rides<br/>
  <em>OOP Final Project · 2nd Year CS · 2025–2026</em><br/>
  <sub>© 2025–2026 Team KamSamLiDa</sub>
</p>
