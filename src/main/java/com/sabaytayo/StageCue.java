package com.sabaytayo;

// Encapsulates visual stage direction for a single dialogue beat:
// optional full-screen Event CG angle cut, camera framing, character sprites, and motion effect.
public class StageCue {

    public enum CameraAngle {
        WIDE,
        TWO_SEAT,
        FOCUS_LEFT,
        FOCUS_RIGHT,
        WINDOW_PAN,
        DRAMATIC_ZOOM
    }

    public enum EffectType {
        NONE,
        ENTRANCE_SLIDE,
        TRAFFIC_SWAY,
        BRAKE_JOLT,
        WARM_LEAN,
        GENTLE_NOD,
        AWKWARD_SLUMP,
        STOP_SLOWDOWN,
        STAND_UP,
        KILIG_FLUSTER,
        PLAYFUL_HOP,
        SHAKE_BLUR,
        QUIET_LOOK_AWAY,
        BUS_HEADLIGHT_ARRIVAL
    }

    public static final String CG_BUS_STOP_WAIT = "/assets/CG/cg_bus_stop_wait0.png";
    public static final String CG_BUS_STOP_WAIT1 = "/assets/CG/cg_bus_stop_wait1.png";
    public static final String CG_BOARDING = "/assets/CG/cg_boarding_seat.png";
    public static final String CG_ASK_SEAT = "/assets/CG/cg_ask_seat.png";
    public static final String CG_TRAFFIC_WINDOW = "/assets/CG/cg_traffic_window.png";
    public static final String CG_SUDDEN_BRAKE = "/assets/CG/cg_sudden_brake.png";
    public static final String CG_QUIET_WINDOW = "/assets/CG/cg_rainy_window_quiet.png";
    public static final String CG_WARM_SMILE = "/assets/CG/cg_warm_earphone_smile.png";

    // Returns a short shot description for the in-game Missing-CG placeholder card.
    public static String getCgDescription(String cgPath) {
        if (cgPath == null) {
            return "";
        }
        switch (cgPath) {
            case CG_BUS_STOP_WAIT:
                return "Close-up of MC waiting at the rainy twilight bus stop, watching the wet street.";
            case CG_BUS_STOP_WAIT1:
                return "MC's eyes light up with a hopeful smile as the bus arrives.";
            case CG_BOARDING:
                return "Rainy bus aisle POV — walking down the crowded aisle and spotting the stranger by the window with one free seat left.";
            case CG_ASK_SEAT:
                return "MC standing by the aisle asking \"Excuse me, may nakaupo ba rito?\" while stranger glances up.";
            case CG_TRAFFIC_WINDOW:
                return "Rain-streaked bus window with heavy twilight traffic; stranger adjusts one earphone looking outside.";
            case CG_SUDDEN_BRAKE:
                return "Sudden brake jolt — stranger lurches forward and lightly bumps head on the seat in front.";
            case CG_QUIET_WINDOW:
                return "Quiet distance — raindrops on glass, blurred streetlights, unspoken silence between seats.";
            case CG_WARM_SMILE:
                return "Warm Lane highlight — stranger removes one earphone and turns toward MC with a warm smile.";
            default:
                return "Event CG artwork slot (16:9 PNG).";
        }
    }

    private final String cgPath;
    private final boolean useWideBackground;
    private final CameraAngle cameraAngle;
    private final String maleMood;
    private final String femMood;
    private final boolean showMale;
    private final boolean showFem;
    private final boolean showConductor;
    private final EffectType effectType;
    private final boolean playBrakeSfx;
    private final boolean playHeadThudSfx;
    private final boolean playPhoneNotificationSfx;
    private final boolean fadeResetTransition;

    public StageCue(String cgPath, boolean useWideBackground, CameraAngle cameraAngle,
                    String maleMood, String femMood, boolean showMale, boolean showFem,
                    EffectType effectType, boolean playBrakeSfx) {
        this(cgPath, useWideBackground, cameraAngle, maleMood, femMood,
                showMale, showFem, effectType, playBrakeSfx, false, false, false, false);
    }

    public StageCue(String cgPath, boolean useWideBackground, CameraAngle cameraAngle,
                    String maleMood, String femMood, boolean showMale, boolean showFem,
                    EffectType effectType, boolean playBrakeSfx,
                    boolean playHeadThudSfx, boolean playPhoneNotificationSfx) {
        this(cgPath, useWideBackground, cameraAngle, maleMood, femMood,
                showMale, showFem, effectType, playBrakeSfx, playHeadThudSfx, playPhoneNotificationSfx, false, false);
    }

    public StageCue(String cgPath, boolean useWideBackground, CameraAngle cameraAngle,
                    String maleMood, String femMood, boolean showMale, boolean showFem,
                    EffectType effectType, boolean playBrakeSfx,
                    boolean playHeadThudSfx, boolean playPhoneNotificationSfx, boolean showConductor) {
        this(cgPath, useWideBackground, cameraAngle, maleMood, femMood,
                showMale, showFem, effectType, playBrakeSfx, playHeadThudSfx, playPhoneNotificationSfx,
                showConductor, false);
    }

    private StageCue(String cgPath, boolean useWideBackground, CameraAngle cameraAngle,
                     String maleMood, String femMood, boolean showMale, boolean showFem,
                     EffectType effectType, boolean playBrakeSfx,
                     boolean playHeadThudSfx, boolean playPhoneNotificationSfx,
                     boolean showConductor, boolean fadeResetTransition) {
        this.cgPath = cgPath;
        this.useWideBackground = useWideBackground;
        this.cameraAngle = cameraAngle;
        this.maleMood = maleMood;
        this.femMood = femMood;
        this.showMale = showMale;
        this.showFem = showFem;
        this.showConductor = showConductor;
        this.effectType = effectType;
        this.playBrakeSfx = playBrakeSfx;
        this.playHeadThudSfx = playHeadThudSfx;
        this.playPhoneNotificationSfx = playPhoneNotificationSfx;
        this.fadeResetTransition = fadeResetTransition;
    }

    public String getCgPath() {
        return cgPath;
    }

    public boolean isUseWideBackground() {
        return useWideBackground;
    }

    public CameraAngle getCameraAngle() {
        return cameraAngle;
    }

    public String getMaleMood() {
        return maleMood;
    }

    public String getFemMood() {
        return femMood;
    }

    public boolean isShowMale() {
        return showMale;
    }

    public boolean isShowFem() {
        return showFem;
    }

    public boolean isShowConductor() {
        return showConductor;
    }

    public EffectType getEffectType() {
        return effectType;
    }

    public boolean isPlayBrakeSfx() {
        return playBrakeSfx;
    }

    public boolean isPlayHeadThudSfx() {
        return playHeadThudSfx;
    }

    public boolean isPlayPhoneNotificationSfx() {
        return playPhoneNotificationSfx;
    }

    public boolean isFadeResetTransition() {
        return fadeResetTransition;
    }

    // Marks this cue to fade to black, show the beat's narrator text, then fade out to reveal the reset stage.
    public StageCue withFadeResetTransition() {
        return new StageCue(cgPath, useWideBackground, cameraAngle,
                maleMood, femMood, showMale, showFem, effectType, playBrakeSfx,
                playHeadThudSfx, playPhoneNotificationSfx, showConductor, true);
    }

    // Returns a copy of this cue without replaying motion effects or SFX (for split follow-up beats).
    public StageCue withoutEffect() {
        return new StageCue(cgPath, useWideBackground, cameraAngle,
                maleMood, femMood, showMale, showFem, EffectType.NONE, false, false, false, showConductor);
    }

    // Returns a copy of this cue with a different stranger expression (no effect or SFX replay).
    public StageCue withFemMood(String newFemMood) {
        return new StageCue(cgPath, useWideBackground, cameraAngle,
                maleMood, newFemMood, showMale, showFem, EffectType.NONE, false, false, false, showConductor);
    }

    // Returns true for scenes where the stranger still has her earphones on.
    public static boolean isEarphoneScene(String sceneId) {
        if (sceneId == null) {
            return false;
        }
        switch (sceneId) {
            case "S01":
            case "S02":
            case "S03":
            case "S04A":
            case "S04B":
            case "S04C":
            case "S05A":
            case "S05B":
            case "S06B":
                return true;
            default:
                return false;
        }
    }

    private StageCue withEarphonesForScene(String sceneId) {
        if (!isEarphoneScene(sceneId) || femMood == null
                || "phone_looking".equals(femMood) || femMood.endsWith("_earphones")) {
            return this;
        }
        return new StageCue(cgPath, useWideBackground, cameraAngle,
                maleMood, femMood + "_earphones", showMale, showFem, effectType, playBrakeSfx,
                playHeadThudSfx, playPhoneNotificationSfx, showConductor, fadeResetTransition);
    }

    // Adjusts the stranger's sprite for the follow-up beats of a choice reaction.
    // - After a flustered reaction, once she starts talking she switches to flustered_laugh.
    // - The traffic line uses neutral_talking while she speaks and plain neutral on narration.
    public static StageCue adjustReactionBeat(StageCue cue, String speaker, boolean strangerHasSpoken) {
        boolean isNarrator = "Narrator".equals(speaker);
        String mood = cue.getFemMood();
        String suffix = (mood != null && mood.endsWith("_earphones")) ? "_earphones" : "";
        String baseMood = suffix.isEmpty() ? mood : mood.substring(0, mood.length() - suffix.length());
        if ("flustered".equals(baseMood) && (strangerHasSpoken || !isNarrator)) {
            return cue.withFemMood("flustered_laugh" + suffix);
        }
        if ("neutral_talking".equals(baseMood) && isNarrator) {
            return cue.withFemMood("neutral" + suffix);
        }
        if ("wincing_talking".equals(baseMood) && isNarrator) {
            return cue.withFemMood("wince" + suffix);
        }
        return cue;
    }

    // Returns the visual stage direction for a specific scene and dialogue beat index.
    public static StageCue forSceneBeat(String sceneId, int beatIndex, Momentum momentum) {
        return forSceneBeat(sceneId, beatIndex, momentum, "STANDARD");
    }

    // Returns the visual stage direction for a specific scene, dialogue beat index, and S08 branch.
    public static StageCue forSceneBeat(String sceneId, int beatIndex, Momentum momentum, String s08Variant) {
        return buildSceneBeatCue(sceneId, beatIndex, momentum, s08Variant).withEarphonesForScene(sceneId);
    }

    private static StageCue buildSceneBeatCue(String sceneId, int beatIndex, Momentum momentum, String s08Variant) {
        int m = (momentum != null) ? momentum.getValue() : 0;

        switch (sceneId) {
            case "S01":
                if (beatIndex == 0) {
                    // Beat 0: Close-up of MC waiting at the rainy bus stop
                    return new StageCue(CG_BUS_STOP_WAIT, true, CameraAngle.TWO_SEAT,
                            "deadpan", "neutral", false, false, EffectType.NONE, false);
                } else if (beatIndex == 1) {
                    // Beat 1: MC's eyes light up — "Oh, here's the bus!"
                    return new StageCue(CG_BUS_STOP_WAIT1, true, CameraAngle.FOCUS_LEFT,
                            "surprised", "neutral", false, false, EffectType.BUS_HEADLIGHT_ARRIVAL, false);
                } else if (beatIndex == 2) {
                    // Beat 2: Rainy bus aisle POV — spotting the girl and the last empty seat
                    return new StageCue(CG_BOARDING, true, CameraAngle.WIDE,
                            "neutral", "neutral", false, false, EffectType.TRAFFIC_SWAY, false);
                } else if (beatIndex == 3) {
                    // Beat 3: MC asks "Excuse me, may nakaupo ba rito?" (CG of MC standing; fallback hides MC until seated)
                    return new StageCue(CG_ASK_SEAT, false, CameraAngle.FOCUS_RIGHT,
                            "neutral", "neutral", false, true, EffectType.NONE, false);
                } else {
                    // Beat 4: Stranger shifts bag and nods while MC settles in — keep ask-seat CG until advancing to S02
                    return new StageCue(CG_ASK_SEAT, false, CameraAngle.FOCUS_RIGHT,
                            "neutral", "shy", false, true, EffectType.NONE, false);
                }

            case "S02":
                if (beatIndex == 0) {
                    return new StageCue(CG_TRAFFIC_WINDOW, false, CameraAngle.WINDOW_PAN,
                            "neutral", "phone_looking", true, true, EffectType.TRAFFIC_SWAY, false);
                } else {
                    return new StageCue(null, false, CameraAngle.TWO_SEAT,
                            "awkward", "phone_looking", true, true, EffectType.NONE, false);
                }

            case "S03":
                if (beatIndex == 0) {
                    // Calm beat before the brake: both return to neutral expressions in quiet silence
                    return new StageCue(null, false, CameraAngle.TWO_SEAT,
                            "neutral", "neutral", true, true, EffectType.NONE, false);
                }
                // Notable action: Sudden brake cuts to full-screen CG angle (or dramatic zoom/jolt fallback)
                boolean firstImpact = (beatIndex == 1);
                boolean headBumpBeat = (beatIndex == 2);
                EffectType brakeEffect = firstImpact ? EffectType.BRAKE_JOLT : EffectType.NONE;
                CameraAngle s03Angle = headBumpBeat ? CameraAngle.FOCUS_RIGHT
                        : (firstImpact ? CameraAngle.DRAMATIC_ZOOM : CameraAngle.TWO_SEAT);
                String s03Male = firstImpact ? "surprised" : "awkward";
                String s03Fem = firstImpact ? "surprised" : "wince";
                return new StageCue(CG_SUDDEN_BRAKE, false, s03Angle,
                        s03Male, s03Fem, true, true, brakeEffect, firstImpact, headBumpBeat, false);

            case "S04A":
                return new StageCue(null, false, beatIndex == 1 ? CameraAngle.FOCUS_RIGHT : CameraAngle.TWO_SEAT,
                        "relieved_smile", beatIndex == 0 ? "shy" : "warm_smile", true, true,
                        beatIndex == 0 ? EffectType.WARM_LEAN : EffectType.NONE, false);

            case "S04B":
                boolean warmS04B = (m >= 0);
                return new StageCue(null, false, CameraAngle.TWO_SEAT,
                        warmS04B ? "relieved_smile" : "awkward",
                        warmS04B ? "warm_smile" : "annoyed",
                        true, true,
                        beatIndex == 0 ? (warmS04B ? EffectType.GENTLE_NOD : EffectType.AWKWARD_SLUMP) : EffectType.NONE,
                        false);

            case "S04C":
                return new StageCue(CG_QUIET_WINDOW, false, CameraAngle.WINDOW_PAN,
                        "deadpan", "annoyed", true, true, EffectType.AWKWARD_SLUMP, false);

            case "S05A":
                if (beatIndex == 0) {
                    return new StageCue(null, false, CameraAngle.TWO_SEAT,
                            "neutral", "neutral", true, true, EffectType.TRAFFIC_SWAY, false, false, true)
                            .withFadeResetTransition();
                } else if (beatIndex == 1) {
                    return new StageCue(null, false, CameraAngle.TWO_SEAT,
                            "sincere", "neutral", true, true, EffectType.WARM_LEAN, false);
                } else if (beatIndex == 2) {
                    // Key moment: she shares her name with a warm smile
                    return new StageCue(null, false, CameraAngle.FOCUS_RIGHT,
                            "sincere", "warm_smile", true, true, EffectType.GENTLE_NOD, false);
                } else {
                    return new StageCue(null, false, CameraAngle.TWO_SEAT,
                            "relieved_smile", "warm_smile", true, true, EffectType.NONE, false);
                }

            case "S05B":
                if (beatIndex == 0) {
                    return new StageCue(CG_QUIET_WINDOW, false, CameraAngle.WINDOW_PAN,
                            "awkward", "phone_looking", true, true, EffectType.QUIET_LOOK_AWAY, false);
                } else {
                    return new StageCue(null, false, CameraAngle.TWO_SEAT,
                            "awkward", "phone_looking", true, true, EffectType.NONE, false);
                }

            case "S06A":
                // Warm Lane highlight: she removes one earphone and smiles warmly
                return new StageCue(CG_WARM_SMILE, false, CameraAngle.FOCUS_RIGHT,
                        "sincere", "warm_smile", true, true,
                        beatIndex == 0 ? EffectType.WARM_LEAN : EffectType.NONE, false);

            case "S06B":
                if (beatIndex == 0) {
                    return new StageCue(CG_QUIET_WINDOW, false, CameraAngle.WINDOW_PAN,
                            "awkward", "phone_looking", true, true, EffectType.AWKWARD_SLUMP, false);
                } else if (beatIndex == 1) {
                    return new StageCue(null, false, CameraAngle.TWO_SEAT,
                            "awkward", "phone_looking", true, true, EffectType.NONE, false);
                } else {
                    return new StageCue(null, false, CameraAngle.TWO_SEAT,
                            "awkward", "neutral", true, true, EffectType.GENTLE_NOD, false);
                }

            case "S07":
                String maleMoodS07 = (m >= 2) ? "relieved_smile" : "neutral";
                String femMoodS07 = (m >= 2) ? "warm_smile" : "surprised";
                boolean conductorVisible = (beatIndex == 0 || beatIndex == 1);
                EffectType s07Effect = (beatIndex == 0) ? EffectType.STOP_SLOWDOWN : EffectType.NONE;
                return new StageCue(null, false, CameraAngle.TWO_SEAT,
                        maleMoodS07, femMoodS07, true, true,
                        s07Effect, false, false, false, conductorVisible);

            case "S08":
                String variant = (s08Variant != null) ? s08Variant : "STANDARD";
                if ("LOVERS".equals(variant)) {
                    // Stay seated dialogue-only climax (no CG, no exit lookback)
                    if (beatIndex == 0) {
                        return new StageCue(null, false, CameraAngle.TWO_SEAT,
                                "neutral", "neutral", true, true, EffectType.NONE, false, false, false, true);
                    } else if (beatIndex == 1) {
                        return new StageCue(null, false, CameraAngle.TWO_SEAT,
                                "sincere", "neutral", true, true, EffectType.NONE, false);
                    } else if (beatIndex == 2) {
                        return new StageCue(null, false, CameraAngle.FOCUS_RIGHT,
                                "sincere", "warm_smile", true, true, EffectType.GENTLE_NOD, false);
                    } else {
                        return new StageCue(null, false, CameraAngle.TWO_SEAT,
                                "flustered", "warm_smile", true, true, EffectType.WARM_LEAN, false);
                    }
                } else if ("BLOCKED".equals(variant)) {
                    // Option B: Conductor calls -> Stranger stands up first and walks straight past MC
                    if (beatIndex == 0) {
                        return new StageCue(null, false, CameraAngle.TWO_SEAT,
                                "awkward", "annoyed", true, true, EffectType.NONE, false, false, false, true);
                    } else if (beatIndex == 1) {
                        return new StageCue(null, false, CameraAngle.TWO_SEAT,
                                "surprised", "annoyed", true, true, EffectType.AWKWARD_SLUMP, false);
                    } else if (beatIndex == 2) {
                        return new StageCue(null, false, CameraAngle.FOCUS_RIGHT,
                                "awkward", "annoyed", true, true, EffectType.NONE, false);
                    } else {
                        return new StageCue(CG_QUIET_WINDOW, false, CameraAngle.WINDOW_PAN,
                                "deadpan", "annoyed", true, false, EffectType.QUIET_LOOK_AWAY, false);
                    }
                } else {
                    // STANDARD: Best Friends / Rivals / Just Strangers — Conductor calls -> MC stands & looks back
                    String maleMoodS08 = (m >= 0) ? "sincere" : "neutral";
                    String femMoodS08 = (m >= 0) ? "shy" : "neutral";
                    if (beatIndex == 0) {
                        return new StageCue(null, false, CameraAngle.TWO_SEAT,
                                maleMoodS08, femMoodS08, true, true, EffectType.NONE, false, false, false, true);
                    } else if (beatIndex == 1) {
                        // Two-seat parting sprites before final choice; EndingView immediately plays the Ending CG
                        return new StageCue(null, false, CameraAngle.TWO_SEAT,
                                maleMoodS08, femMoodS08, true, true, EffectType.STAND_UP, false);
                    } else {
                        return new StageCue(null, false, CameraAngle.TWO_SEAT,
                                maleMoodS08, femMoodS08, true, true, EffectType.NONE, false);
                    }
                }

            default:
                return new StageCue(null, false, CameraAngle.TWO_SEAT,
                        "neutral", "neutral", true, true, EffectType.NONE, false);
        }
    }

    // Returns stage direction for Beat 0 of a player choice (steady two-shot when speaking, or rainy window on Quiet).
    public static StageCue forChoiceSpeakBeat(DialogueChoice choice) {
        return forChoiceSpeakBeat(choice, null);
    }

    // Scene-aware version of forChoiceSpeakBeat so earphoned scenes preserve earphones on Quiet fallbacks.
    public static StageCue forChoiceSpeakBeat(DialogueChoice choice, String sceneId) {
        String tone = (choice != null && choice.getTone() != null) ? choice.getTone() : "";
        switch (tone) {
            case "Flirty":
            case "Sarcastic":
                return new StageCue(null, false, CameraAngle.TWO_SEAT,
                        "smirk", null, true, true, EffectType.NONE, false);
            case "Sincere":
                String speakMood = (choice != null && choice.getText() != null
                        && choice.getText().contains("Okay ka lang"))
                        ? "concerned"
                        : "sincere";
                return new StageCue(null, false, CameraAngle.TWO_SEAT,
                        speakMood, null, true, true, EffectType.NONE, false);
            case "Blunt":
                return new StageCue(null, false, CameraAngle.TWO_SEAT,
                        "deadpan", null, true, true, EffectType.NONE, false);
            default:
                // Quiet / ContinueChoice switches briefly to the rainy window angle
                return new StageCue(CG_QUIET_WINDOW, false, CameraAngle.WINDOW_PAN,
                        "deadpan", "neutral", true, true, EffectType.QUIET_LOOK_AWAY, false)
                        .withEarphonesForScene(sceneId);
        }
    }

    // Returns stage direction for Beat 1 of a choice (zooms in only on genuine emotional/warm reactions).
    public static StageCue forChoiceReactionBeat(DialogueChoice choice, String reaction, Momentum momentum) {
        return forChoiceReactionBeat(choice, reaction, momentum, null);
    }

    // Scene-aware version of forChoiceReactionBeat so earphoned scenes select earphoned stranger sprites.
    public static StageCue forChoiceReactionBeat(DialogueChoice choice, String reaction,
                                                   Momentum momentum, String sceneId) {
        return buildChoiceReactionCue(choice, reaction, momentum).withEarphonesForScene(sceneId);
    }

    private static StageCue buildChoiceReactionCue(DialogueChoice choice, String reaction, Momentum momentum) {
        boolean isWarm = momentum != null && momentum.getValue() >= 0;
        boolean isHighMomentum = momentum != null && momentum.getValue() >= 2;
        String lower = (reaction != null) ? reaction.toLowerCase() : "";
        String tone = (choice != null && choice.getTone() != null) ? choice.getTone() : "";

        switch (tone) {
            case "Flirty":
                if (isHighMomentum || lower.contains("nagulat") || lower.contains("smile")
                        || lower.contains("sure") || lower.contains("uhmm") || lower.contains("sabay tayo")) {
                    boolean numberShared = lower.contains("sure") || lower.contains("okay lang")
                            || lower.contains("sabay tayo");
                    return new StageCue(null, false, CameraAngle.FOCUS_RIGHT,
                            "flustered", "flustered", true, true, EffectType.KILIG_FLUSTER,
                            false, false, numberShared);
                }
                return new StageCue(null, false, CameraAngle.TWO_SEAT,
                        "surprised", "surprised", true, true, EffectType.SHAKE_BLUR, false);

            case "Sincere":
                // S02 traffic line: she answers in a neutral talking pose
                if (choice != null && choice.getText() != null && choice.getText().contains("traffic ngayon")) {
                    return new StageCue(null, false, CameraAngle.TWO_SEAT,
                            "sincere", "neutral_talking", true, true, EffectType.GENTLE_NOD, false);
                }
                // S03 post-brake check-in: MC looks concerned while she talks still wincing from the head bump
                if (choice != null && choice.getText() != null && choice.getText().contains("Okay ka lang")) {
                    return new StageCue(null, false, CameraAngle.TWO_SEAT,
                            "concerned", "wincing_talking", true, true, EffectType.GENTLE_NOD, false);
                }
                if (isWarm) {
                    boolean igShared = lower.contains("follow mo") || lower.contains("waved warmly");
                    boolean extraWarm = igShared || lower.contains("smile") || lower.contains("thank you")
                            || lower.contains("salamat") || lower.contains("nice meeting")
                            || lower.contains("napangiti") || lower.contains("masaya") || lower.contains("oo nga");
                    return new StageCue(null, false, extraWarm ? CameraAngle.FOCUS_RIGHT : CameraAngle.TWO_SEAT,
                            extraWarm ? "relieved_smile" : "sincere", extraWarm ? "warm_smile" : "shy",
                            true, true, EffectType.WARM_LEAN, false, false, igShared);
                }
                return new StageCue(null, false, CameraAngle.TWO_SEAT,
                        "sincere", "shy", true, true, EffectType.GENTLE_NOD, false);

            case "Sarcastic":
                if (isHighMomentum || lower.contains("natawa") || lower.contains("napangiti")
                        || lower.contains("haha") || lower.contains("laugh") || lower.contains("smirk")) {
                    return new StageCue(null, false, CameraAngle.TWO_SEAT,
                            "laughing", "laughing", true, true, EffectType.PLAYFUL_HOP, false);
                }
                return new StageCue(null, false, CameraAngle.TWO_SEAT,
                        "awkward", "annoyed", true, true, EffectType.SHAKE_BLUR, false);

            case "Blunt":
                return new StageCue(null, false, CameraAngle.TWO_SEAT,
                        "deadpan", "annoyed", true, true, EffectType.AWKWARD_SLUMP, false);

            default:
                return new StageCue(CG_QUIET_WINDOW, false, CameraAngle.WINDOW_PAN,
                        "deadpan", "neutral", true, true, EffectType.QUIET_LOOK_AWAY, false);
        }
    }

    private static final String VO_DIR = "/assets/AUDIO/vo/";

    // Resolves the voiceover MP3 path for a scripted scene opening line, or null if unvoiced.
    public static String resolveSceneVoicePath(String sceneId, int beatIndex, String s08Variant) {
        if (sceneId == null) {
            return null;
        }
        switch (sceneId) {
            case "S01":
                if (beatIndex == 1) return VO_DIR + "vo_s01_mc_01.mp3";
                if (beatIndex == 3) return VO_DIR + "vo_s01_mc_02.mp3";
                return null;
            case "S03":
                return (beatIndex == 2) ? VO_DIR + "vo_s03_stranger_01.mp3" : null;
            case "S04A":
                return (beatIndex == 1) ? VO_DIR + "vo_s04a_stranger_01.mp3" : null;
            case "S04B":
                return (beatIndex == 1) ? VO_DIR + "vo_s04b_stranger_01.mp3" : null;
            case "S05A":
                if (beatIndex == 1) return VO_DIR + "vo_s05a_mc_intro.mp3";
                if (beatIndex == 2) return VO_DIR + "vo_s05a_stranger_intro.mp3";
                return null;
            case "S06A":
                return (beatIndex == 1) ? VO_DIR + "vo_s06a_stranger_01.mp3" : null;
            case "S06B":
                if (beatIndex == 1) return VO_DIR + "vo_s06b_mc_01.mp3";
                if (beatIndex == 2) return VO_DIR + "vo_s06b_stranger_01.mp3";
                return null;
            case "S07":
                // Conductor lines are unvoiced
                return null;
            case "S08":
                String variant = (s08Variant != null) ? s08Variant : "STANDARD";
                if ("LOVERS".equals(variant)) {
                    if (beatIndex == 1) return VO_DIR + "vo_s08a_mc_01.mp3";
                    if (beatIndex == 2) return VO_DIR + "vo_s08a_stranger_01.mp3";
                    if (beatIndex == 3) return VO_DIR + "vo_s08a_mc_02.mp3";
                    return null;
                }
                if ("BLOCKED".equals(variant)) {
                    if (beatIndex == 2) return VO_DIR + "vo_s08b_stranger_01.mp3";
                    return null;
                }
                return null;
            default:
                return null;
        }
    }

    // Resolves the MC voiceover MP3 path for Beat 0 of a spoken player choice.
    public static String resolveChoiceSpeakVoicePath(String sceneId, String s08Variant, DialogueChoice choice) {
        if (sceneId == null || choice == null || !choice.isSpokenChoice() || choice.getTone() == null) {
            return null;
        }
        String sceneKey = resolveVoSceneKey(sceneId, s08Variant);
        String toneKey = choice.getTone().toLowerCase();
        String path = VO_DIR + "vo_" + sceneKey + "_mc_" + toneKey + ".mp3";
        return (StageCue.class.getResource(path) != null) ? path : null;
    }

    // Resolves the Stranger's reaction voiceover MP3 path (warm/cold or shared single-take fallback).
    public static String resolveChoiceReactionVoicePath(String sceneId, String s08Variant,
                                                        DialogueChoice choice, Momentum momentum) {
        return resolveChoiceReactionVoicePath(sceneId, s08Variant, choice, momentum, 0);
    }

    // Resolves the Stranger's reaction voiceover MP3 path for a specific spoken beat index (0 = first, 1 = _2, etc.).
    public static String resolveChoiceReactionVoicePath(String sceneId, String s08Variant,
                                                        DialogueChoice choice, Momentum momentum,
                                                        int spokenPartIndex) {
        if (sceneId == null || choice == null || !choice.isSpokenChoice() || choice.getTone() == null) {
            return null;
        }
        if ("S08".equals(sceneId) && "LOVERS".equals(s08Variant)) {
            if (spokenPartIndex > 0) {
                return null;
            }
            String loversPath = VO_DIR + "vo_s08a_stranger_02.mp3";
            return (StageCue.class.getResource(loversPath) != null) ? loversPath : null;
        }
        String sceneKey = resolveVoSceneKey(sceneId, s08Variant);
        String toneKey = choice.getTone().toLowerCase();
        String warmth = (momentum != null && momentum.getValue() >= 0) ? "warm" : "cold";
        String partSuffix = (spokenPartIndex > 0) ? "_" + (spokenPartIndex + 1) : "";

        String specific = VO_DIR + "vo_" + sceneKey + "_stranger_" + toneKey + "_" + warmth + partSuffix + ".mp3";
        if (StageCue.class.getResource(specific) != null) {
            return specific;
        }
        String shared = VO_DIR + "vo_" + sceneKey + "_stranger_" + toneKey + partSuffix + ".mp3";
        if (StageCue.class.getResource(shared) != null) {
            return shared;
        }
        return null;
    }

    private static String resolveVoSceneKey(String sceneId, String s08Variant) {
        if ("S08".equals(sceneId)) {
            if ("LOVERS".equals(s08Variant)) {
                return "s08a";
            }
            if ("BLOCKED".equals(s08Variant)) {
                return "s08b";
            }
            return "s08c";
        }
        return sceneId.toLowerCase();
    }
}
